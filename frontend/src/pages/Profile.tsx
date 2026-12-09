import { Check, ImagePlus, Plus, Trash2, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { DataState, RoleSelect, SkillSelect } from '../components/Domain'
import { Empty, Field, PageHeading, Panel, Tag } from '../components/UI'
import { useSession } from '../context/session'
import { uploadBody, useData, useSave } from '../hooks/data'
import { api, errorMessage } from '../services/api'
import type { Profile } from '../types/account'
import type { Career, Project, Skill, UserSkill } from '../types/domain'

function ProfileForm({ profile }: { profile: Profile }) {
  const { updateName } = useSession()
  const roles = useData<Career[]>('/careers')
  const [value, setValue] = useState(profile)
  const save = useSave(async (data: Profile) => (await api.put<Profile>('/profile', data)).data,
    { message: 'Profile updated.', onSaved: (data) => { setValue(data); updateName(data.name) } })
  const set = <K extends keyof Profile>(name: K, data: Profile[K]) => setValue((previous) => ({ ...previous, [name]: data }))
  return <form className="form-stack" onSubmit={(event) => { event.preventDefault(); save.mutate(value) }}>
    <div className="grid-two"><Field label="Full name"><input required minLength={2} maxLength={120} value={value.name} onChange={(e) => set('name', e.target.value)} /></Field>
      <Field label="Headline"><input maxLength={160} value={value.headline} onChange={(e) => set('headline', e.target.value)} placeholder="BCA student, for example" /></Field></div>
    <div className="grid-two"><DataState query={roles}>{(items) => <RoleSelect roles={items} label="Target career" value={value.target_role_id} set={(id) => set('target_role_id', id)} />}</DataState>
      <Field label="Weekly study hours"><input type="number" min={1} max={40} required value={value.weekly_hours} onChange={(e) => set('weekly_hours', Number(e.target.value))} /></Field></div>
    <Field label="Education"><textarea maxLength={4000} value={value.education} onChange={(e) => set('education', e.target.value)} /></Field>
    <Field label="Experience"><textarea maxLength={4000} value={value.experience} onChange={(e) => set('experience', e.target.value)} /></Field>
    <Field label="Career interests"><textarea maxLength={4000} value={value.interests} onChange={(e) => set('interests', e.target.value)} /></Field>
    <div><button className="button primary" disabled={save.isPending}><Check size={16} /> Save profile</button></div>
  </form>
}

function Picture({ profile }: { profile: Profile }) {
  const [preview, setPreview] = useState<string>()
  const [revision, setRevision] = useState(0)
  const upload = useSave((file: File) => api.put('/profile/avatar', uploadBody(file)), { message: 'Profile picture updated.', onSaved: () => setRevision((n) => n + 1) })
  const remove = useSave(() => api.delete('/profile/avatar'), { message: 'Profile picture removed.' })
  useEffect(() => {
    if (!profile.has_avatar) return
    let active = true
    let url: string | undefined
    api.get<Blob>('/profile/avatar', { responseType: 'blob' }).then(({ data }) => {
      if (active) { url = URL.createObjectURL(data); setPreview(url) }
    }).catch((error) => { if (active) toast.error(errorMessage(error)) })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [profile.has_avatar, revision])
  return <div className="picture-row">
    {profile.has_avatar && preview ? <img className="profile-picture" alt="Your profile" src={preview} /> : <span className="avatar profile-picture">{profile.name.slice(0, 2).toUpperCase()}</span>}
    <div className="profile-identity"><strong>{profile.name}</strong>{profile.headline && <small>{profile.headline}</small>}</div>
    <div className="actions"><label className="button secondary file-button"><ImagePlus size={16} /> {upload.isPending ? 'Uploading…' : 'Upload picture'}
      <input aria-label="Upload picture" type="file" accept="image/png,image/jpeg,image/webp" disabled={upload.isPending}
        onChange={(event) => { const file = event.target.files?.[0]; if (file) upload.mutate(file); event.target.value = '' }} /></label>
      {profile.has_avatar && <button className="button secondary" disabled={remove.isPending} onClick={() => remove.mutate()}>Remove picture</button>}</div>
  </div>
}

function Skills() {
  const skills = useData<Skill[]>('/skills')
  const mine = useData<UserSkill[]>('/skills/mine')
  const [selected, setSelected] = useState<number | null>(null)
  const [level, setLevel] = useState(0)
  const save = useSave(({ id, proficiency }: { id: number; proficiency: number }) => api.put(`/skills/mine/${id}`, { proficiency }), {
    message: 'Skill saved.', onSaved: () => setSelected(null),
  })
  const remove = useSave((id: number) => api.delete(`/skills/mine/${id}`), { message: 'Skill removed.' })
  return <Panel title="My skills" className="soft-panel"><div className="stack">
    <DataState query={mine}>{(items) => items.length ? <ul className="table-list">{items.map((skill) => <li key={skill.id}><div><strong>{skill.name}</strong><small>{skill.category}</small></div>
      <Tag tone="info">{skill.proficiency ? `${skill.proficiency}/5` : 'Unassessed'}</Tag>
      <button className="button secondary" onClick={() => { setSelected(skill.id); setLevel(skill.proficiency) }}>Edit</button>
      <button className="icon-button" aria-label={`Remove ${skill.name}`} disabled={remove.isPending} onClick={() => remove.mutate(skill.id)}><Trash2 size={16} /></button>
    </li>)}</ul> : <Empty title="Add your first skill">Select a catalogue skill below.</Empty>}</DataState>
    <form className="inline-form" onSubmit={(event) => { event.preventDefault(); if (selected) save.mutate({ id: selected, proficiency: level }) }}>
      <DataState query={skills}>{(items) => <SkillSelect skills={items} value={selected} set={(id) => { setSelected(id); setLevel(mine.data?.find((skill) => skill.id === id)?.proficiency ?? 0) }} />}</DataState>
      <Field label="Proficiency"><select value={level} onChange={(event) => setLevel(Number(event.target.value))}><option value={0}>Unassessed</option>
        {[1, 2, 3, 4, 5].map((number) => <option key={number} value={number}>{number} / 5</option>)}</select></Field>
      <button className="button secondary" disabled={!selected || save.isPending}>Save skill</button>
    </form>
  </div></Panel>
}

function Projects() {
  const projects = useData<Project[]>('/profile/projects')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [editing, setEditing] = useState<number | null>(null)
  const save = useSave((project: { name: string; description: string; completed: boolean; id?: number }) =>
    project.id ? api.put(`/profile/projects/${project.id}`, project) : api.post('/profile/projects', project),
    { message: 'Project saved.' })
  const remove = useSave((id: number) => api.delete(`/profile/projects/${id}`), { message: 'Project removed.' })
  return <Panel title="Portfolio projects"><div className="stack"><DataState query={projects}>{(items) => items.length ?
    <ul className="table-list">{items.map((item) => <li key={item.id}><div><strong>{item.name}</strong><small>{item.description}</small></div>
      <label className="check-label"><input type="checkbox" checked={item.completed} disabled={save.isPending} onChange={(event) => save.mutate({ ...item, completed: event.target.checked })} /> Complete</label>
      <button className="button secondary" onClick={() => { setEditing(item.id); setName(item.name); setDescription(item.description) }}>Edit</button>
      <button className="icon-button" aria-label={`Remove ${item.name}`} disabled={remove.isPending} onClick={() => remove.mutate(item.id)}><Trash2 size={16} /></button></li>)}</ul>
    : <Empty title="No portfolio projects yet">Add work you can point to during an interview.</Empty>}</DataState>
    <form className="form-stack" onSubmit={(event) => { event.preventDefault(); save.mutate({ id: editing ?? undefined, name, description,
      completed: projects.data?.find((item) => item.id === editing)?.completed ?? false }, { onSuccess: () => { setEditing(null); setName(''); setDescription('') } }) }}>
      <Field label="Project name"><input required minLength={2} maxLength={140} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Project description"><textarea maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
      <div className="actions"><button className="button secondary" disabled={save.isPending}><Plus size={16} /> {editing ? 'Save changes' : 'Add project'}</button>
        {editing && <button type="button" className="button secondary" onClick={() => { setEditing(null); setName(''); setDescription('') }}>Cancel</button>}</div>
    </form></div></Panel>
}

export default function ProfilePage() {
  const profile = useData<Profile>('/profile')
  return <><PageHeading icon={UserRound} title="My profile" />
    <div className="split"><div className="stack"><Panel title="Profile details" className="featured-panel"><DataState query={profile}>{(data) => <>
      <Picture profile={data} /><ProfileForm profile={data} /></>}</DataState></Panel><Projects /></div><Skills /></div>
  </>
}
