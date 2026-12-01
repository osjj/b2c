import 'server-only'
import { cookies } from 'next/headers'
import { auth } from './auth'
import { prisma } from './prisma'

/** Rendering an empty checkout must not create a cart or try to write a new session cookie. */
export async function findCheckoutCart() {
  const session = await auth()
  const userId = session?.user?.id
  const sessionId = userId ? undefined : (await cookies()).get('cart_session')?.value
  if (!userId && !sessionId) return null
  return prisma.cart.findFirst({
    where: userId ? { userId } : { sessionId },
    select: { id: true, userId: true, items: { select: { id: true, productId: true, variantId: true, quantity: true } } },
  })
}
