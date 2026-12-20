import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { generateImages } from '@/lib/openai'
import type { GenerateImageResponse } from '@/types/ai-generation'

export const maxDuration = 300

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json<GenerateImageResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const result = await generateImages(await request.json().catch(() => null))

    if (!result.success || !result.images) {
      return NextResponse.json<GenerateImageResponse>(
        { success: false, error: result.error || 'Failed to generate images' },
        { status: result.invalidInput ? 400 : 500 }
      )
    }

    return NextResponse.json<GenerateImageResponse>({
      success: true,
      images: result.images,
    })
  } catch {
    return NextResponse.json<GenerateImageResponse>(
      { success: false, error: 'Failed to generate images' },
      { status: 500 }
    )
  }
}
