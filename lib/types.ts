export type Profile = {
  id: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
}

export type Semester = {
  id: string
  user_id: string
  name: string
  start_date: string // YYYY-MM-DD
  end_date: string   // YYYY-MM-DD
  created_at: string
}

export type Class = {
  id: string
  name: string
  location: string | null
  color: string
  semester_id: string | null
  credits: number | null
  description: string | null
  created_at: string
  updated_at: string
  user_id: string
  teacher_id: string | null
}

export type Teacher = {
  id: string
  user_id: string
  name: string
  email: string | null
  phone: string | null
  office_location: string | null
  department: string | null
  website: string | null
  notes: string | null
  created_at: string
}

export type ClassSchedule = {
  id: string
  class_id: string
  day_of_week: number // 0 = Sunday, 6 = Saturday
  start_time: string  // HH:MM:SS
  end_time: string    // HH:MM:SS
}

export type OfficeHours = {
  id: string
  teacher_id: string
  day_of_week: number | null
  start_time: string | null
  end_time: string | null
  location: string | null
  notes: string | null
}

export type Assignment = {
  id: string
  class_id: string
  title: string
  description: string | null
  due_date: string | null
  completed: boolean
  created_at: string
  grade: number | null
}

export type Exam = {
  id: string
  class_id: string
  title: string
  description: string | null
  exam_date: string | null
  location: string | null
  completed: boolean
  created_at: string
  grade: number | null
}

export type Note = {
  id: string
  class_id: string
  title: string
  file_url: string | null
  file_name: string | null
  file_type: string | null
  file_size: number | null
  created_at: string
  content: string | null
  tags: string[]
  note_date: string | null  // YYYY-MM-DD, user-specified date for the note
}

export type Resource = {
  id: string
  class_id: string
  title: string
  description: string | null
  resource_type: string
  file_url: string | null
  file_name: string | null
  file_type: string | null
  file_size: number | null
  external_url: string | null
  created_at: string
}

export type Organization = {
  id: string
  user_id: string
  name: string
  type: string
  description: string | null
  color: string
  website: string | null
  location: string | null
  created_at: string
}

export type OrgEvent = {
  id: string
  user_id: string
  organization_id: string | null
  title: string
  description: string | null
  category: string
  event_date: string | null   // YYYY-MM-DD
  start_time: string | null   // HH:MM:SS
  end_time: string | null     // HH:MM:SS
  location: string | null
  attended: boolean
  created_at: string
}

export type OrganizationWithEvents = Organization & { events: OrgEvent[] }

export type EventWithOrg = OrgEvent & {
  organizations: Pick<Organization, 'id' | 'name' | 'color'> | null
}

// Join types for common queries
export type ClassWithTeacher = Class & {
  teachers: Teacher | null
}

export type ClassWithSchedules = Class & {
  class_schedules: ClassSchedule[]
}

export type TeacherWithOfficeHours = Teacher & {
  office_hours: OfficeHours[]
}

export type ClassFull = Class & {
  teachers: Teacher | null
  class_schedules: ClassSchedule[]
}
