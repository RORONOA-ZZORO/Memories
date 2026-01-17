import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'

export default async function LifePage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/auth/login')
    }

    const { data: posts } = await supabase
        .from('posts')
        .select(`
      *,
      author:profiles(name, department, profile_image)
    `)
        .eq('category', 'life')
        .order('created_at', { ascending: false })

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
            <Navbar />
            <main className="py-10">
                <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Life at College</h1>
                        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Share your personal experiences, advice, and motivation.</p>
                    </div>

                    <div className="space-y-6">
                        {posts?.map((post) => (
                            <div key={post.id} className="overflow-hidden rounded-lg bg-white shadow dark:bg-gray-800">
                                <div className="p-6">
                                    <div className="flex space-x-3">
                                        <div className="h-10 w-10 flex-shrink-0 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 font-bold">
                                            {post.author?.name?.[0] || '?'}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                                                {post.author?.name}
                                            </p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                                {post.author?.department} • {new Date(post.created_at).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                                            Life
                                        </span>
                                    </div>
                                    <div className="mt-4">
                                        <p className="text-base text-gray-500 dark:text-gray-300">
                                            {post.content}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {(!posts || posts.length === 0) && (
                            <div className="text-center py-12">
                                <p className="text-gray-500">No life stories yet. Share yours!</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}
