export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  branch?: string | null
  batch_year?: string | null
  course_prefix?: string | null
  semester?: number | null
  bio?: string | null
  verified: boolean
  skills?: string[] | null
  created_at: string
  updated_at: string
}

export interface Post {
  id: string
  user_id: string
  content: string
  media_url: string | null
  likes_count: number
  comments_count?: number
  created_at: string
}

export interface PostAuthor {
  id: string
  full_name: string | null
  avatar_url: string | null
  verified: boolean
}

export interface PostWithAuthor extends Post {
  profiles: PostAuthor | null
  is_liked?: boolean
}

export interface PostLike {
  id: string
  post_id: string
  user_id: string
  created_at: string
}

export interface MarketplaceListing {
  id: string
  user_id: string
  title: string
  description: string
  price: number
  category: string
  image_url: string | null
  status: 'available' | 'sold'
  created_at: string
  updated_at: string
}

export interface MarketplaceListingWithAuthor extends MarketplaceListing {
  profiles: PostAuthor | null
}

export interface Tag {
  id: string
  name: string
  slug: string
  color: string
}

export interface NoteTag {
  tag: Tag
}

export interface AcademicNote {
  id: string
  user_id: string
  title: string
  subject: string
  course: string
  description: string | null
  file_url: string
  file_size_bytes: number | null
  download_count: number
  semester: string | null
  created_at: string
  updated_at: string
}

export interface AcademicNoteWithAuthor extends AcademicNote {
  profiles: PostAuthor | null
  note_tags: NoteTag[]
}

export interface CampusEvent {
  id: string
  organizer_id: string
  title: string
  description: string
  location: string
  start_time: string
  end_time: string
  max_attendees: number | null
  created_at: string
}

export interface EventRsvp {
  id: string
  event_id: string
  user_id: string
  created_at: string
}

export interface CampusEventWithDetails extends CampusEvent {
  organizer: PostAuthor | null
  _count?: {
    rsvps: number
  }
  is_rsvped?: boolean
}

export interface Message {
  id: string
  sender_id: string
  receiver_id: string
  content: string
  read: boolean
  created_at: string
}
