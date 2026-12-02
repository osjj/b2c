"use server";

import { prisma } from "@/lib/prisma";
import { revalidateStorefrontPath } from '@/i18n/revalidate'
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth-utils";

export type SeoSettings = {
  defaultTitle: string;
  titleTemplate: string;
  defaultDescription: string;
  googleVerification?: string;
  bingVerification?: string;
  yandexVerification?: string;
  defaultOgImage?: string;
  twitterHandle?: string;
  facebookAppId?: string;
  customRobotsTxt?: string;
}

const SEO_SETTINGS_KEY = "seo_settings";

export async function getSeoSettings(): Promise<SeoSettings | null> {
  const setting = await prisma.setting.findUnique({
    where: { key: SEO_SETTINGS_KEY },
  });

  return setting?.value as SeoSettings | null;
}

export async function updateSeoSettings(data: SeoSettings) {
  await requireAdmin();

  await prisma.setting.upsert({
    where: { key: SEO_SETTINGS_KEY },
    update: { value: data },
    create: { key: SEO_SETTINGS_KEY, value: data },
  });

  revalidatePath("/admin/settings");
  revalidateStorefrontPath("/");

  return { success: true };
}
