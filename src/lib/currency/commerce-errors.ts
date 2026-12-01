const messages = {
  "Name is required": "nameRequired",
  "Phone is required": "phoneRequired",
  "Province is required": "provinceRequired",
  "City is required": "cityRequired",
  "District is required": "districtRequired",
  "Street address is required": "streetRequired",
  "Invalid email": "invalidEmail",
  "Name must be at least 2 characters": "accountNameLength",
  "Phone must be at most 30 characters": "accountPhoneLength",
  "Please login first": "notAuthorized",
  "Unauthorized": "notAuthorized",
  "Order not found": "orderNotFound",
  "Order cannot be cancelled": "cannotCancel",
  "invalidRequest": "invalidRequest",
  "invalidEmail": "invalidEmail",
  "invalidExpectedPrice": "invalidExpectedPrice",
  "nameRequired": "nameRequired",
  "invalidSelection": "invalidSelection",
  "emptyCart": "emptyCart",
  "unavailableItem": "unavailableItem",
  "orderFailed": "orderFailed",
  "quoteFailed": "quoteFailed",
  "quoteConflict": "quoteConflict"
} as const

export function commerceErrorKey(message?: string) {
  return message && Object.hasOwn(messages, message) ? messages[message as keyof typeof messages] : 'invalidRequest'
}
