# Rhythm and Blue

## Current State
New project. No existing backend or frontend code.

## Requested Changes (Diff)

### Add
- Role-based auth (Student / Admin) with persistent on-chain sessions
- Dashboard: upcoming classes, quick stats (next class, attendance rate, fee status), personalized greeting, in-app notification badges
- Class Schedule: list with date, time, instructor, dance style. Admin CRUD
- Attendance: student self-mark; admin mark/view all per class
- Fees/Payment Tracker: per-student Paid/Pending status. Admin update; student view own
- Announcements: admin post (title, body, timestamp); all users view feed
- Media: admin upload audio/video files; students browse and play
- Gallery: photo/video grid with lightbox. Admin upload; all browse
- Contact/About: studio info, location, contact, social links, description
- Admin Panel: dedicated dashboard -- student list, class mgmt, attendance mgmt, fee mgmt, announcements, media uploads
- Bottom navigation: Home, Schedule, Gallery, Announcements, Profile

### Modify
- Nothing (new project)

### Remove
- Nothing

## Implementation Plan
1. Select components: authorization, blob-storage
2. Generate Motoko backend with:
   - User profiles with roles (student/admin)
   - Classes CRUD
   - Attendance records per class per student
   - Fee status per student
   - Announcements CRUD
   - Media records (audio/video) with blob-storage references
   - Gallery items with blob-storage references
   - Notification badges (unread announcement count)
3. Build React frontend:
   - Dark theme, black/purple/white palette
   - Mobile-first, Android-optimized layout
   - Bottom navigation bar (Home, Schedule, Gallery, Announcements, Profile)
   - Smooth animations/transitions
   - Student views: Dashboard, Schedule, Gallery, Announcements, Profile, Media player
   - Admin Panel: manage students, classes, attendance, fees, announcements, media, gallery
   - Lightbox viewer for gallery
   - Audio/video player for media
   - Contact/About page accessible from Profile tab
