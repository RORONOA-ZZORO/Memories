'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function createPost(formData: FormData) {
    const content = formData.get('content') as string
    const category = formData.get('category') as string || 'life'

    if (!content) return

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/auth/login')
    }

    await supabase.from('posts').insert({
        content,
        author_id: user.id,
        category,
    })

    revalidatePath('/')
    revalidatePath('/life')
}

export async function createDiscussion(formData: FormData) {
    const title = formData.get('title') as string
    const content = formData.get('content') as string
    const type = formData.get('type') as 'college' | 'department'

    if (!title || !content || !type) return

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/auth/login')
    }

    // Get user's department for dept-only discussions
    const { data: profile } = await supabase
        .from('profiles')
        .select('department')
        .eq('id', user.id)
        .single()

    await supabase.from('discussions').insert({
        title,
        content,
        type,
        author_id: user.id,
        department: type === 'department' ? profile?.department : null,
    })

    revalidatePath('/discussions')
}
