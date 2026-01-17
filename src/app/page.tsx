import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'

export default async function Home() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Fetch posts with author profiles
  const { data: posts } = await supabase
    .from('posts')
    .select(`
      *,
      author:profiles(name, department, profile_image)
    `)
    .order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <Navbar />
      <main className="py-10">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Your Feed</h1>
            <button className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              New Post
            </button>
          </div>

          <div className="space-y-6">
            {/* Post Input Placeholder */}
            <div className="overflow-hidden rounded-lg bg-white shadow dark:bg-gray-800">
              <div className="p-6">
                <div className="flex space-x-3">
                  <div className="h-10 w-10 flex-shrink-0 rounded-full bg-gray-300 dark:bg-gray-600"></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      Share your thoughts...
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {posts?.map((post) => (
              <div key={post.id} className="overflow-hidden rounded-lg bg-white shadow dark:bg-gray-800">
                <div className="p-6">
                  <div className="flex space-x-3">
                    <div className="h-10 w-10 flex-shrink-0 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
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
                  </div>
                  <div className="mt-4">
                    <p className="text-base text-gray-500 dark:text-gray-300">
                      {post.content}
                    </p>
                  </div>
                </div>
                <div className="bg-gray-50 px-6 py-4 dark:bg-gray-700">
                  <div className="flex space-x-6">
                    <button className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">Like</button>
                    <button className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">Comment</button>
                  </div>
                </div>
              </div>
            ))}

            {(!posts || posts.length === 0) && (
              <div className="text-center py-12">
                <p className="text-gray-500">No posts yet. Be the first to share!</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
