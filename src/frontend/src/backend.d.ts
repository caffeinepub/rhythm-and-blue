import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export interface DanceClass {
    title: string;
    danceStyle: string;
    description: string;
    classId: bigint;
    durationMinutes: bigint;
    dateTimestamp: bigint;
    timeText: string;
    instructorName: string;
}
export interface MediaItem {
    title: string;
    externalBlob: ExternalBlob;
    description: string;
    mediaType: Variant_audio_video;
    mediaId: bigint;
}
export interface FeeRecord {
    status: FeeStatus;
    month: string;
    studentId: Principal;
    notes: string;
}
export interface Announcement {
    title: string;
    postedAt: bigint;
    body: string;
    isImportant: boolean;
    announcementId: bigint;
}
export interface AttendanceRecord {
    status: AttendanceStatus;
    studentId: Principal;
    classId: bigint;
    markedAt: bigint;
}
export interface GalleryItem {
    title: string;
    externalBlob: ExternalBlob;
    description: string;
    mediaType: Variant_video_photo;
    galleryId: bigint;
}
export interface UserProfile {
    name: string;
    joinedAt: bigint;
    role: Variant_admin_student;
    email: string;
    phone: string;
}
export enum AttendanceStatus {
    present = "present",
    late = "late",
    absent = "absent"
}
export enum FeeStatus {
    pending = "pending",
    paid = "paid"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_admin_student {
    admin = "admin",
    student = "student"
}
export enum Variant_audio_video {
    audio = "audio",
    video = "video"
}
export enum Variant_video_photo {
    video = "video",
    photo = "photo"
}
export interface backendInterface {
    addGalleryItem(title: string, mediaType: Variant_video_photo, externalBlob: ExternalBlob, description: string): Promise<bigint>;
    addMediaItem(title: string, mediaType: Variant_audio_video, externalBlob: ExternalBlob, description: string): Promise<bigint>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createAnnouncement(title: string, body: string, postedAt: bigint, isImportant: boolean): Promise<bigint>;
    createClass(title: string, danceStyle: string, instructorName: string, dateTimestamp: bigint, timeText: string, durationMinutes: bigint, description: string): Promise<bigint>;
    createOrUpdateFeeRecord(studentId: Principal, month: string, status: FeeStatus, notes: string): Promise<void>;
    deleteAnnouncement(announcementId: bigint): Promise<void>;
    deleteClass(classId: bigint): Promise<void>;
    deleteGalleryItem(galleryId: bigint): Promise<void>;
    deleteMediaItem(mediaId: bigint): Promise<void>;
    getAllAnnouncements(): Promise<Array<Announcement>>;
    getAllFeeRecords(): Promise<Array<FeeRecord>>;
    getAllStudentProfiles(): Promise<Array<UserProfile>>;
    getAttendanceByClass(classId: bigint): Promise<Array<AttendanceRecord>>;
    getAttendanceByStudent(studentId: Principal): Promise<Array<AttendanceRecord>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getFeeRecordsByStudent(studentId: Principal): Promise<Array<FeeRecord>>;
    getGallery(): Promise<Array<GalleryItem>>;
    getMediaLibrary(): Promise<Array<MediaItem>>;
    getUnreadAnnouncementCount(): Promise<bigint>;
    getUpcomingClasses(): Promise<Array<DanceClass>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    initialize(adminToken: string, userProvidedToken: string): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    markAnnouncementAsRead(announcementId: bigint): Promise<void>;
    markAttendance(classId: bigint, studentId: Principal, status: AttendanceStatus, markedAt: bigint): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    updateClass(classId: bigint, title: string, danceStyle: string, instructorName: string, dateTimestamp: bigint, timeText: string, durationMinutes: bigint, description: string): Promise<void>;
}
