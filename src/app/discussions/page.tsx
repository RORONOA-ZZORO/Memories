import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/Navbar'

export default async function DiscussionsPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/auth/login')
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('department')
        .eq('id', user.id)
        .single()

    const queryParams = await searchParams
    const view = queryParams.view === 'department' ? 'department' : 'college'

    let query = supabase
        .from('discussions')
        .select(`
      *,
      author:profiles(name, department, profile_image)
    `)
        .order('created_at', { ascending: false })

    if (view === 'department') {
        query = query.eq('type', 'department').eq('department', profile?.department)
    } else {
        query = query.eq('type', 'college')
    }

    const { data: discussions } = await query

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
            <Navbar />
            <main className="py-10">
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-8 flex items-center justify-between">
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Discussions</h1>
                        <a href="/discussions/new" className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
                            Start Discussion
                        </a>
                    </div>

                    <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
                        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                            <a
                                href="/discussions?view=college"
                                className={`
                  ${view === 'college'
                                        ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'}
                  whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium
                `}
                            >
                                College Wide
                            </a>
                            <a
                                href="/discussions?view=department"
                                className={`
                  ${view === 'department'
                                        ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'}
                  whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium
                `}
                            >
                                My Department ({profile?.department})
                            </a>
                        </nav>
                    </div>

                    <div className="space-y-4">
                        {discussions?.map((discussion) => (
                            <div key={discussion.id} className="overflow-hidden rounded-lg bg-white shadow dark:bg-gray-800">
                                <div className="p-6">
                                    <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white">
                                        {discussion.title}
                                    </h3>
                                    <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400">
                                        <span className="truncate">Started by {discussion.author?.name}</span>
                                        <span className="mx-1">&middot;</span>
                                        <span>{new Date(discussion.created_at).toLocaleDateString()}</span>
                                        {discussion.type === 'department' && (
                                            <>
                                                <span className="mx-1">&middot;</span>
                                                <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                                    {discussion.department}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                    <div className="mt-4 text-sm text-gray-500 dark:text-gray-300">
                                        {discussion.content}
                                    </div>
                                </div>
                            </div>
                        ))}

                        {(!discussions || discussions.length === 0) && (
                            <div className="text-center py-12">
                                <p className="text-gray-500">No discussions found in this section.</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}
