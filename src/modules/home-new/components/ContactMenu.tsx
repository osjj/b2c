"use client"

import { ArrowUpRight, Mail } from "lucide-react"
import { StorefrontPhoneList } from "@/components/store/storefront-phone-list"
import { storefrontEmails } from "@/lib/storefront-contacts"
import styles from "./contact-menu.module.css"

export function ContactLinks() {
  return (
    <>
      <div className={styles.emails}>
        {storefrontEmails.map(email => (
          <a key={email} href={`mailto:${email}`}>
            <Mail size={16} aria-hidden="true" />
            {email}
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        ))}
      </div>
      <StorefrontPhoneList />
    </>
  )
}
