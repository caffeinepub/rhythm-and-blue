import Map "mo:core/Map";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import Set "mo:core/Set";
import Text "mo:core/Text";
import Blob "mo:core/Blob";
import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  // ================== COMPONENTS
  // The access control component is used for User Profiles only.
  // The backend is trusted to perform data storage/retrieval operations based on user roles.
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinStorage();

  // =================== TYPES

  // User Profiles and Roles
  type UserProfile = {
    name : Text;
    email : Text;
    phone : Text;
    role : {
      #student;
      #admin;
    };
    joinedAt : Int;
  };

  // Dance Classes/Events
  type DanceClass = {
    classId : Nat;
    title : Text;
    danceStyle : Text;
    instructorName : Text;
    dateTimestamp : Int;
    timeText : Text;
    durationMinutes : Nat;
    description : Text;
  };

  // Attendance Records
  type AttendanceStatus = { #present; #absent; #late };

  type AttendanceRecord = {
    classId : Nat;
    studentId : Principal;
    status : AttendanceStatus;
    markedAt : Int;
  };

  // Fee Management
  type FeeStatus = { #paid; #pending };

  type FeeRecord = {
    month : Text;
    studentId : Principal;
    status : FeeStatus;
    notes : Text;
  };

  // Announcements
  type Announcement = {
    announcementId : Nat;
    title : Text;
    body : Text;
    postedAt : Int;
    isImportant : Bool;
  };

  // Media Library & Gallery
  type MediaItem = {
    mediaId : Nat;
    title : Text;
    mediaType : { #audio; #video };
    externalBlob : Storage.ExternalBlob;
    description : Text;
  };

  type GalleryItem = {
    galleryId : Nat;
    title : Text;
    mediaType : { #photo; #video };
    externalBlob : Storage.ExternalBlob;
    description : Text;
  };

  // =================== MODULES

  module UserProfile {
    public func compare(a : UserProfile, b : UserProfile) : Order.Order {
      switch (Text.compare(a.name, b.name)) {
        case (#equal) { Text.compare(a.email, b.email) };
        case (order) { order };
      };
    };
  };

  module DanceClass {
    public func compare(a : DanceClass, b : DanceClass) : Order.Order {
      Nat.compare(a.classId, b.classId);
    };
  };

  module AttendanceKey {
    public func compare(a : AttendanceKey, b : AttendanceKey) : Order.Order {
      switch (Nat.compare(a.0, b.0)) {
        case (#equal) { Principal.compare(a.1, b.1) };
        case (order) { order };
      };
    };
  };

  module FeeKey {
    public func compare(a : (Principal, Text), b : (Principal, Text)) : Order.Order {
      switch (Principal.compare(a.0, b.0)) {
        case (#equal) { Text.compare(a.1, b.1) };
        case (order) { order };
      };
    };
  };

  module AnnouncementReadKey {
    public func compare(a : (Principal, Nat), b : (Principal, Nat)) : Order.Order {
      switch (Principal.compare(a.0, b.0)) {
        case (#equal) { Nat.compare(a.1, b.1) };
        case (order) { order };
      };
    };
  };

  // =================== STORAGE

  // User Profiles
  let userProfiles = Map.empty<Principal, UserProfile>();

  // Classes
  let danceClasses = Map.empty<Nat, DanceClass>();
  var nextClassId = 1;

  // Attendance Records
  type AttendanceKey = (Nat, Principal); // (classId, studentId)
  let attendanceRecords = Map.empty<AttendanceKey, AttendanceRecord>();

  // Fee Records
  let feeRecords = Map.empty<(Principal, Text), FeeRecord>(); // (studentId, month)

  // Announcements
  let announcements = Map.empty<Nat, Announcement>();
  var nextAnnouncementId = 1;

  // Announcement read tracking
  let announcementReads = Map.empty<(Principal, Nat), ()>();

  // Media Library
  let mediaLibrary = Map.empty<Nat, MediaItem>();
  var nextMediaId = 1;

  // Gallery
  let gallery = Map.empty<Nat, GalleryItem>();
  var nextGalleryId = 1;

  // =================== HELPER FUNCTIONS

  func isUserAdmin(principal : Principal) : Bool {
    switch (userProfiles.get(principal)) {
      case (?profile) { profile.role == #admin };
      case null { false };
    };
  };

  func isUserStudent(principal : Principal) : Bool {
    switch (userProfiles.get(principal)) {
      case (?profile) { profile.role == #student };
      case null { false };
    };
  };

  // =================== USER PROFILES

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    if (caller != user and not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    if (caller.toText() == "2vxsx-fae") {
      Runtime.trap("Anonymous principal cannot save/update profile");
    };
    userProfiles.add(caller, profile);
  };

  public query ({ caller }) func getAllStudentProfiles() : async [UserProfile] {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can list all students");
    };
    userProfiles.values().toArray().filter(func(p) { p.role == #student }).sort();
  };

  // =================== CLASSES

  public query ({ caller }) func getUpcomingClasses() : async [DanceClass] {
    // All users including guests can view classes
    danceClasses.values().toArray().sort();
  };

  public shared ({ caller }) func createClass(
    title : Text,
    danceStyle : Text,
    instructorName : Text,
    dateTimestamp : Int,
    timeText : Text,
    durationMinutes : Nat,
    description : Text
  ) : async Nat {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can create classes");
    };
    let classId = nextClassId;
    nextClassId += 1;
    let newClass : DanceClass = {
      classId;
      title;
      danceStyle;
      instructorName;
      dateTimestamp;
      timeText;
      durationMinutes;
      description;
    };
    danceClasses.add(classId, newClass);
    classId;
  };

  public shared ({ caller }) func updateClass(
    classId : Nat,
    title : Text,
    danceStyle : Text,
    instructorName : Text,
    dateTimestamp : Int,
    timeText : Text,
    durationMinutes : Nat,
    description : Text
  ) : async () {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can update classes");
    };
    let updatedClass : DanceClass = {
      classId;
      title;
      danceStyle;
      instructorName;
      dateTimestamp;
      timeText;
      durationMinutes;
      description;
    };
    danceClasses.add(classId, updatedClass);
  };

  public shared ({ caller }) func deleteClass(classId : Nat) : async () {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can delete classes");
    };
    danceClasses.remove(classId);
  };

  // =================== ATTENDANCE

  public query ({ caller }) func getAttendanceByStudent(studentId : Principal) : async [AttendanceRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view attendance");
    };
    if (caller != studentId and not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Can only view your own attendance");
    };
    attendanceRecords.values().toArray().filter(func(record) { record.studentId == studentId });
  };

  public query ({ caller }) func getAttendanceByClass(classId : Nat) : async [AttendanceRecord] {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can view class attendance");
    };
    attendanceRecords.values().toArray().filter(func(record) { record.classId == classId });
  };

  public shared ({ caller }) func markAttendance(
    classId : Nat,
    studentId : Principal,
    status : AttendanceStatus,
    markedAt : Int
  ) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can mark attendance");
    };
    // Students can only mark their own attendance, admins can mark any
    if (caller != studentId and not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Students can only mark their own attendance");
    };
    let key : AttendanceKey = (classId, studentId);
    let record : AttendanceRecord = {
      classId;
      studentId;
      status;
      markedAt;
    };
    attendanceRecords.add(key, record);
  };

  // =================== FEE MANAGEMENT

  public query ({ caller }) func getFeeRecordsByStudent(studentId : Principal) : async [FeeRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view fee records");
    };
    if (caller != studentId and not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Students can only view their own fee records");
    };
    feeRecords.values().toArray().filter(func(record) { record.studentId == studentId });
  };

  public query ({ caller }) func getAllFeeRecords() : async [FeeRecord] {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can view all fee records");
    };
    feeRecords.values().toArray();
  };

  public shared ({ caller }) func createOrUpdateFeeRecord(
    studentId : Principal,
    month : Text,
    status : FeeStatus,
    notes : Text
  ) : async () {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can create or update fee records");
    };
    let key = (studentId, month);
    let record : FeeRecord = {
      month;
      studentId;
      status;
      notes;
    };
    feeRecords.add(key, record);
  };

  // =================== ANNOUNCEMENTS

  public query ({ caller }) func getAllAnnouncements() : async [Announcement] {
    // All users including guests can view announcements
    announcements.values().toArray();
  };

  public query ({ caller }) func getUnreadAnnouncementCount() : async Nat {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can check unread count");
    };
    let totalAnnouncements = announcements.size();
    let readCount = announcementReads.entries().toArray().filter(func((key, _)) { key.0 == caller }).size();
    if (totalAnnouncements <= readCount) {
      0;
    } else {
      totalAnnouncements - readCount;
    };
  };

  public shared ({ caller }) func createAnnouncement(
    title : Text,
    body : Text,
    postedAt : Int,
    isImportant : Bool
  ) : async Nat {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can create announcements");
    };
    let announcementId = nextAnnouncementId;
    nextAnnouncementId += 1;
    let announcement : Announcement = {
      announcementId;
      title;
      body;
      postedAt;
      isImportant;
    };
    announcements.add(announcementId, announcement);
    announcementId;
  };

  public shared ({ caller }) func deleteAnnouncement(announcementId : Nat) : async () {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can delete announcements");
    };
    announcements.remove(announcementId);
  };

  public shared ({ caller }) func markAnnouncementAsRead(announcementId : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can mark announcements as read");
    };
    let key = (caller, announcementId);
    announcementReads.add(key, ());
  };

  // =================== MEDIA LIBRARY

  public query ({ caller }) func getMediaLibrary() : async [MediaItem] {
    // All users including guests can view media library
    mediaLibrary.values().toArray();
  };

  public shared ({ caller }) func addMediaItem(
    title : Text,
    mediaType : { #audio; #video },
    externalBlob : Storage.ExternalBlob,
    description : Text
  ) : async Nat {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can add media items");
    };
    let mediaId = nextMediaId;
    nextMediaId += 1;
    let item : MediaItem = {
      mediaId;
      title;
      mediaType;
      externalBlob;
      description;
    };
    mediaLibrary.add(mediaId, item);
    mediaId;
  };

  public shared ({ caller }) func deleteMediaItem(mediaId : Nat) : async () {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can delete media items");
    };
    mediaLibrary.remove(mediaId);
  };

  // =================== GALLERY

  public query ({ caller }) func getGallery() : async [GalleryItem] {
    // All users including guests can view gallery
    gallery.values().toArray();
  };

  public shared ({ caller }) func addGalleryItem(
    title : Text,
    mediaType : { #photo; #video },
    externalBlob : Storage.ExternalBlob,
    description : Text
  ) : async Nat {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can add gallery items");
    };
    let galleryId = nextGalleryId;
    nextGalleryId += 1;
    let item : GalleryItem = {
      galleryId;
      title;
      mediaType;
      externalBlob;
      description;
    };
    gallery.add(galleryId, item);
    galleryId;
  };

  public shared ({ caller }) func deleteGalleryItem(galleryId : Nat) : async () {
    if (not isUserAdmin(caller)) {
      Runtime.trap("Unauthorized: Only admins can delete gallery items");
    };
    gallery.remove(galleryId);
  };

  // =================== INIT

  public shared ({ caller }) func initialize(adminToken : Text, userProvidedToken : Text) : async () {
    AccessControl.initialize(accessControlState, caller, adminToken, userProvidedToken);
  };
};
