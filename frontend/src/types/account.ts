export type Account = { id: number; email: string; name: string; role: 'student' | 'admin'; is_guest: boolean }
export type Session = { access_token: string; user: Account }
export type Profile = {
  name: string
  headline: string
  education: string
  experience: string
  interests: string
  weekly_hours: number
  target_role_id: number | null
  has_avatar: boolean
}
export type Role = { id: number; name: string; category: string; description: string }
