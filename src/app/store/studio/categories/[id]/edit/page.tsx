import { getCurrentTenant } from '@/lib/tenant-context'
import { notFound, redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const maker = await getCurrentTenant()
  if (!maker) notFound()

  const category = await prisma.category.findFirst({
    where: { id, makerId: maker.id },
  })
  if (!category) notFound()

  async function updateCategory(formData: FormData) {
    'use server'
    const m = await getCurrentTenant()
    if (!m) return

    const name = formData.get('name') as string
    const description = formData.get('description') as string
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const status = (formData.get('status') as string) === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE'

    await prisma.category.update({
      where: { id },
      data: { name, slug, description: description || null, status },
    })

    redirect('/store/studio/categories')
  }

  return (
    <div style={{ maxWidth: '600px' }}>
      <h1 style={{
        fontFamily: '"Source Serif 4", serif', fontSize: '26px', fontWeight: '400',
        color: '#29261b', marginBottom: '32px',
      }}>
        Edit Category
      </h1>

      <form action={updateCategory}>
        <div style={{
          backgroundColor: '#f5f0e8', border: '1px solid #e8e0d4',
          borderRadius: '10px', padding: '28px',
          display: 'flex', flexDirection: 'column', gap: '18px',
        }}>
          <div>
            <label style={{
              display: 'block', fontSize: '12px', fontWeight: '500',
              color: '#6b6455', marginBottom: '6px',
            }}>
              Category Name *
            </label>
            <input name="name" required defaultValue={category.name} style={{
              width: '100%', padding: '10px 14px',
              backgroundColor: '#fefdfb', border: '1px solid #e8e0d4',
              borderRadius: '6px', fontSize: '14px', color: '#29261b', boxSizing: 'border-box',
            }} />
          </div>

          <div>
            <label style={{
              display: 'block', fontSize: '12px', fontWeight: '500',
              color: '#6b6455', marginBottom: '6px',
            }}>
              Description
            </label>
            <textarea name="description" rows={3} defaultValue={category.description ?? ''} style={{
              width: '100%', padding: '10px 14px',
              backgroundColor: '#fefdfb', border: '1px solid #e8e0d4',
              borderRadius: '6px', fontSize: '14px', color: '#29261b',
              boxSizing: 'border-box', resize: 'vertical',
            }} />
          </div>

          <div>
            <label style={{
              display: 'block', fontSize: '12px', fontWeight: '500',
              color: '#6b6455', marginBottom: '6px',
            }}>
              Status
            </label>
            <select name="status" defaultValue={category.status} style={{
              padding: '10px 14px',
              backgroundColor: '#fefdfb', border: '1px solid #e8e0d4',
              borderRadius: '6px', fontSize: '14px', color: '#29261b',
            }}>
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '12px', paddingTop: '8px' }}>
            <button type="submit" style={{
              backgroundColor: '#29261b', color: '#fefdfb',
              padding: '11px 28px', borderRadius: '6px', border: 'none',
              fontSize: '14px', cursor: 'pointer',
            }}>
              Save Changes
            </button>
            <a href="/store/studio/categories" style={{
              padding: '11px 24px', borderRadius: '6px',
              fontSize: '14px', color: '#6b6455', textDecoration: 'none',
              border: '1px solid #e8e0d4',
            }}>
              Cancel
            </a>
          </div>
        </div>
      </form>
    </div>
  )
}
