'use server'

import { revalidateStorefrontPath } from '@/i18n/revalidate'
import { redirect } from '@/i18n/navigation'
import { getLocale } from 'next-intl/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { z } from 'zod'
import { findCheckoutCart } from '@/lib/checkout-cart'
import { resolveCommerceItems, UnavailableItemError } from '@/lib/commerce-catalog'
import { chargeTotals, commerceSelectionSchema } from '@/lib/currency/commerce'
import { readCommerceSnapshot } from '@/lib/currency/snapshot'

const shippingAddressSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(1, 'Phone is required'),
  province: z.string().min(1, 'Province is required'),
  city: z.string().min(1, 'City is required'),
  district: z.string().min(1, 'District is required'),
  street: z.string().min(1, 'Street address is required'),
  zipCode: z.string().optional(),
})

const checkoutSchema = z.object({
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  shippingAddress: shippingAddressSchema,
  note: z.string().optional(),
  saveAddress: z.boolean().optional(),
})

export type CheckoutState = {
  error?: string
  errors?: Record<string, string[]>
  orderId?: string
}

// Generate unique order number
function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `ORD-${timestamp}-${random}`
}

// Create order from checkout
export async function createOrder(
  prevState: CheckoutState,
  formData: FormData
): Promise<CheckoutState> {
  const selection = commerceSelectionSchema.safeParse({
    locale: formData.get('locale') ?? await getLocale(), currency: formData.get('currency') ?? undefined,
  })
  if (!selection.success) return { error: 'invalidSelection' }
  const cart = await findCheckoutCart()
  if (!cart?.items.length) return { error: 'emptyCart' }
  let submittedItems = cart.items
  const submitted = formData.get('cartItems')
  if (submitted !== null) {
    try {
      const requested = z.array(z.object({ productId: z.string(), variantId: z.string().nullable(), quantity: z.number().int().positive() })).nonempty().parse(JSON.parse(String(submitted)))
      submittedItems = cart.items.filter(item => requested.some(row => row.productId === item.productId && row.variantId === item.variantId && row.quantity === item.quantity))
      if (submittedItems.length !== requested.length) return { error: 'unavailableItem' }
    } catch {
      return { error: 'invalidRequest' }
    }
  }
  const userId = cart.userId

  // Parse form data
  const rawData = {
    email: formData.get('email'),
    phone: formData.get('phone') || '',
    shippingAddress: {
      name: formData.get('shippingName'),
      phone: formData.get('shippingPhone'),
      province: formData.get('province'),
      city: formData.get('city'),
      district: formData.get('district'),
      street: formData.get('street'),
      zipCode: formData.get('zipCode') || '',
    },
    note: formData.get('note') || '',
    saveAddress: formData.get('saveAddress') === 'true',
  }

  const result = checkoutSchema.safeParse(rawData)
  if (!result.success) {
    // Flatten nested errors for proper display
    const flatErrors: Record<string, string[]> = {}
    const formatted = result.error.format()

    // Handle top-level errors
    if (formatted.email?._errors) flatErrors.email = formatted.email._errors
    if (formatted.phone?._errors) flatErrors.phone = formatted.phone._errors

    // Handle shipping address errors
    const shippingErrors = formatted.shippingAddress
    if (shippingErrors && typeof shippingErrors === 'object') {
      if ('name' in shippingErrors && shippingErrors.name?._errors)
        flatErrors.name = shippingErrors.name._errors
      if ('phone' in shippingErrors && shippingErrors.phone?._errors)
        flatErrors.shippingPhone = shippingErrors.phone._errors
      if ('province' in shippingErrors && shippingErrors.province?._errors)
        flatErrors.province = shippingErrors.province._errors
      if ('city' in shippingErrors && shippingErrors.city?._errors)
        flatErrors.city = shippingErrors.city._errors
      if ('district' in shippingErrors && shippingErrors.district?._errors)
        flatErrors.district = shippingErrors.district._errors
      if ('street' in shippingErrors && shippingErrors.street?._errors)
        flatErrors.street = shippingErrors.street._errors
    }

    return { errors: flatErrors }
  }

  const { email, phone, shippingAddress, note, saveAddress } = result.data

  let orderId: string
  try {
    const snapshot = await readCommerceSnapshot(selection.data)
    const order = await prisma.$transaction(async tx => {
      // Claim precisely the submitted cart rows. A concurrent checkout or quantity edit rolls back the entire order.
      const claim = await tx.cartItem.deleteMany({ where: {
        cartId: cart.id, OR: submittedItems.map(({ id, quantity }) => ({ id, quantity })),
      } })
      if (claim.count !== submittedItems.length) throw new UnavailableItemError()
      const cartItems = await resolveCommerceItems(submittedItems, snapshot.locale, tx)
      const totals = chargeTotals(cartItems, Number(snapshot.exchangeRate))
      // Create order
      const newOrder = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId,
          email,
          phone,
          status: 'PENDING',
          paymentStatus: 'PENDING',
          ...snapshot,
          subtotal: totals.subtotal, shippingFee: totals.shippingFee, total: totals.total,
          note,
          shippingAddress,
          items: {
            create: cartItems.map((item, index) => ({
              productId: item.productId,
              variantId: item.variantId || null,
              name: item.name,
              sku: item.sku,
              price: totals.lines[index].price,
              quantity: item.quantity,
              total: totals.lines[index].total,
            })),
          },
        },
      })

      // Update product stock
      for (const item of cartItems) {
        const data = { stock: { decrement: item.quantity } }
        const stock = { gte: item.quantity }
        const changed = item.variantId
          ? await tx.productVariant.updateMany({ where: { id: item.variantId, productId: item.productId, stock }, data })
          : await tx.product.updateMany({ where: { id: item.productId, stock }, data })
        if (!changed.count) throw new UnavailableItemError()
      }

      // Save address if requested
      if (saveAddress && userId) {
        await tx.address.create({
          data: {
            userId,
            ...shippingAddress,
            isDefault: false,
          },
        })
      }

      return newOrder
    })

    orderId = order.id


  } catch (error) {
    if (error instanceof UnavailableItemError) return { error: 'unavailableItem' }
    console.error('Create order error:', error)
    return { error: 'orderFailed' }
  }

  // Redirect outside try-catch to avoid catching Next.js redirect error
  revalidateStorefrontPath('/account/orders')
  return redirect({ href: { pathname: '/checkout/success', query: { orderId } }, locale: selection.data.locale })
}

// Get order by ID
export async function getOrder(orderId: string) {
  const session = await auth()

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: {
            include: { images: { take: 1 } },
          },
        },
      },
    },
  })

  if (!order) return null

  // Check access: guest order (no userId), owner, or admin
  const isGuestOrder = order.userId === null
  const isOwner = order.userId === session?.user?.id
  const isAdmin = session?.user?.role === 'ADMIN'

  if (!isGuestOrder && !isOwner && !isAdmin) {
    return null
  }

  return order
}

// Get order by order number
export async function getOrderByNumber(orderNumber: string) {
  return prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: {
        include: {
          product: { include: { images: { take: 1 } } },
        },
      },
    },
  })
}

// Get user orders
export async function getUserOrders(page = 1, limit = 10) {
  const session = await auth()
  if (!session?.user?.id) return { orders: [], pagination: { page: 1, totalPages: 1, total: 0 } }

  const where = { userId: session.user.id }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: { include: { images: { take: 1 } } },
          },
          take: 3,
        },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ])

  return {
    orders,
    pagination: {
      page,
      totalPages: Math.ceil(total / limit),
      total,
    },
  }
}

// Cancel order
export async function cancelOrder(orderId: string) {
  const session = await auth()
  if (!session?.user?.id) {
    return { error: 'Unauthorized' }
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  })

  if (!order) {
    return { error: 'Order not found' }
  }

  if (order.userId !== session.user.id) {
    return { error: 'Unauthorized' }
  }

  if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
    return { error: 'Order cannot be cancelled' }
  }

  await prisma.$transaction(async (tx) => {
    // Restore stock
    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        })
      } else {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        })
      }
    }

    // Update order status
    await tx.order.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    })
  })

  revalidateStorefrontPath('/account/orders')
  revalidateStorefrontPath(`/account/orders/${orderId}`)

  return { success: true }
}
