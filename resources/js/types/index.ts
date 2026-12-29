export type AppRoleValue =
    | 'head_depart_fc'
    | 'leader_wilayah_fc'
    | 'leader_rayon_fc'
    | 'member_fc'
    | 'participant'
    | 'fu_team';

export type FcColorToken =
    | 'indigo'
    | 'emerald'
    | 'amber'
    | 'rose'
    | 'teal'
    | 'slate'
    | 'violet'
    | 'terracotta';

export type EventStatusValue = 'draft' | 'published' | 'done';
export type AttendanceStatusValue = 'present' | 'absent' | 'excused';

export type WordUnderstandingValue =
    | 'very_not_understood'
    | 'not_understood'
    | 'understood'
    | 'very_understood';

export type AtmosphereFeelingValue =
    | 'very_warm'
    | 'friendly'
    | 'awkward'
    | 'indifferent';

export interface FeedbackChoiceOption {
    value: string;
    label: string;
    prompt: string;
}

export interface FeedbackBreakdownItem {
    value: string;
    label: string;
    count: number;
}

export interface FormattedRole {
    value: AppRoleValue;
    label: string;
    description?: string;
}

export interface AuthAbilities {
    is_head_depart_fc: boolean;
    is_leader_wilayah_fc: boolean;
    is_leader_rayon_fc: boolean;
    is_member_fc: boolean;
    is_fu_team: boolean;
    can_view_wilayah_dashboard: boolean;
    can_view_lead_dashboard: boolean;
    can_view_events: boolean;
    can_view_head_feedback: boolean;
    can_manage_fc_ops: boolean;
    can_manage_members: boolean;
}

export interface AuthUser {
    id: string;
    member_code: string;
    name: string;
    phone: string | null;
    email: string | null;
    avatar_url: string | null;
    birth_date: string | null;
    wilayah_id: string | null;
    wilayah_name: string | null;
    wilayah_code: string | null;
    family_care_id: string | null;
    family_care_name: string | null;
    family_care_code: string | null;
    has_served_as_rayon_leader: boolean;
    roles: AppRoleValue[];
    formatted_roles: FormattedRole[];
    abilities: AuthAbilities;
}

export interface ActivationInvitePayload {
    purpose?: 'activation' | 'password_reset';
    validity_label?: string;
    user_id: string;
    user_name: string;
    member_code: string;
    role_label: string;
    context_name: string;
    phone: string | null;
    activation_url: string;
    whatsapp_url: string | null;
    expires_at_formatted: string;
}

export interface SharedData {
    name: string;
    appVersion: string;
    auth: {
        user: AuthUser | null;
        unreviewedFeedbackCount: number;
    };
    flash: {
        status?: string | null;
        error?: string | null;
        activationInvite?: ActivationInvitePayload | null;
    };
    [key: string]: unknown;
}

export interface LeaderSummary {
    id: string;
    member_code: string;
    name: string;
    phone: string | null;
}

export interface WilayahListItem {
    id: string;
    code: string;
    name: string;
    slug: string;
    region: string | null;
    color_token: FcColorToken;
    is_active: boolean;
    rayons_count: number;
    leaders: LeaderSummary[];
    members_count: number;
    participants_count: number;
}

export interface RayonListItem {
    id: string;
    wilayah_id: string;
    code: string;
    name: string;
    slug: string;
    region: string | null;
    color_token: FcColorToken;
    regular_schedule: string | null;
    is_active: boolean;
    leaders: LeaderSummary[];
    members_count: number;
    participants_count: number;
}

export interface CandidateLeaderOption {
    id: string;
    member_code: string;
    name: string;
    phone: string | null;
    wilayah_name?: string | null;
    family_care_name?: string | null;
    roles_label: string;
}

export interface CalendarEventItem {
    id: string;
    kind: 'event' | 'birthday' | 'internal_meeting';
    title: string;
    date: string;
    time_label: string | null;
    end_time_label?: string | null;
    wilayah_code?: string | null;
    wilayah_name?: string | null;
    family_care_id: string | null;
    family_care_code: string;
    family_care_name: string;
    color_token: FcColorToken;
    status?: EventStatusValue;
    status_label?: string;
    meeting_mode?: MeetingModeValue;
    meeting_mode_label?: string;
    location?: string | null;
    event_type_name?: string | null;
    scope_label?: string;
    present_count?: number;
    event_url?: string | null;
    can_manage?: boolean;
    role_label?: string;
    phone?: string | null;
    whatsapp_url?: string | null;
    is_participant?: boolean;
    age?: number | null;
}

export type EventRsvpResponseValue = 'going' | 'declined';

export interface EventRsvpSummary {
    going: number;
    declined: number;
    pending: number;
}

export type MeetingModeValue = 'offline' | 'online';

export interface HomeBannerItem {
    id: string;
    title: string | null;
    image_url: string;
    link_url: string | null;
}

export interface HomeBannerAdminItem {
    id: string;
    title: string | null;
    image_url: string;
    link_url: string | null;
    sort_order: number;
    is_active: boolean;
    starts_at: string | null;
    ends_at: string | null;
    starts_at_input: string;
    ends_at_input: string;
    schedule_label: string;
    is_currently_visible: boolean;
}

export interface HomeDraftItem {
    id: string;
    kind: 'event' | 'internal_meeting';
    title: string;
    meta_label: string;
    scheduled_at: string;
    date_formatted: string;
    detail_url: string;
    publish_url: string;
}

export type InternalMeetingScopeValue = 'wilayah_rayons' | 'head_wilayah' | 'head_all_leaders';

export interface InternalMeetingScopeOption {
    value: InternalMeetingScopeValue;
    label: string;
    description: string;
}

export interface InternalMeetingSummaryItem {
    id: string;
    title: string;
    scope: InternalMeetingScopeValue;
    scope_label: string;
    scope_description: string;
    wilayah_name: string | null;
    status: EventStatusValue;
    status_label: string;
    meeting_mode: MeetingModeValue;
    meeting_mode_label: string;
    is_locked: boolean;
    scheduled_at: string;
    event_date_formatted: string;
    location_or_link: string | null;
    agenda_notes: string | null;
    present_count: number;
    can_manage: boolean;
}

export interface InternalMeetingDetailData {
    id: string;
    title: string;
    scope: InternalMeetingScopeValue;
    scope_label: string;
    scope_description: string;
    wilayah_name: string | null;
    status: EventStatusValue;
    status_label: string;
    meeting_mode: MeetingModeValue;
    meeting_mode_label: string;
    is_locked: boolean;
    scheduled_at: string;
    scheduled_at_input: string;
    event_date_formatted: string;
    location_or_link: string | null;
    agenda_notes: string | null;
    creator_name: string | null;
}

export interface InternalMeetingAttendeeItem {
    user_id: string;
    member_code: string;
    name: string;
    phone: string | null;
    role_label: string;
    context_label: string;
    status: AttendanceStatusValue | null;
    checked_in_at_formatted: string | null;
}

export interface InternalMeetingAttendanceSummary {
    total_invited: number;
    present: number;
    excused: number;
    absent: number;
    unmarked: number;
}

export interface EventTypeItem {
    id: string;
    name: string;
    is_active: boolean;
    events_count?: number;
}

export interface EventSummaryItem {
    id: string;
    family_care_id: string;
    family_care_code: string;
    family_care_name: string;
    wilayah_name: string | null;
    color_token: FcColorToken;
    title: string;
    event_type_id: string | null;
    event_type_name: string;
    status: EventStatusValue;
    status_label: string;
    scheduled_at: string;
    event_date_input: string;
    event_date_formatted: string;
    duration_minutes: number;
    location: string | null;
    description: string | null;
    excerpt: string | null;
    devotion_title: string | null;
    devotion_verses: string[];
    devotion_content: string | null;
    poster_url: string | null;
    highlight_preview_url: string | null;
    gdrive_archive_url: string | null;
    present_count: number;
    photos_count: number;
    feedbacks_count: number;
    is_pin_active: boolean;
    feedback_pin: string | null;
    can_manage_event: boolean;
    my_rsvp_response?: EventRsvpResponseValue | null;
}

export interface EventPhotoItem {
    id: string;
    url: string;
    caption: string | null;
    sort_order: number;
}

export interface EventDetailData {
    id: string;
    family_care_code?: string;
    family_care_name?: string;
    wilayah_name?: string | null;
    title: string;
    event_type_id: string | null;
    event_type_name: string;
    status: EventStatusValue;
    status_label: string;
    is_locked: boolean;
    scheduled_at: string;
    scheduled_at_input: string;
    event_date_formatted: string;
    duration_minutes: number;
    location: string | null;
    description: string | null;
    devotion_title: string | null;
    devotion_verses: string[];
    devotion_content: string | null;
    poster_url: string | null;
    gdrive_archive_url: string | null;
    share_url: string;
    photos: EventPhotoItem[];
}

export interface AttendanceMemberItem {
    user_id: string;
    member_code: string;
    name: string;
    phone: string | null;
    birth_date_formatted: string | null;
    role: AppRoleValue;
    role_label: string;
    status: AttendanceStatusValue | null;
    checked_in_at_formatted: string | null;
    rsvp_response: EventRsvpResponseValue | null;
    rsvp_decline_reason: string | null;
    rsvp_whatsapp_url: string | null;
    can_rsvp: boolean;
}

export interface AttendanceSummaryCounts {
    present: number;
    absent: number;
    excused: number;
    unmarked: number;
}

export interface FeedbackItem {
    id: string;
    event_id?: string;
    event_title?: string;
    event_type_label?: string;
    event_date?: string;
    word_understanding: WordUnderstandingValue;
    word_understanding_label: string;
    word_explanation: string | null;
    atmosphere_feeling: AtmosphereFeelingValue;
    atmosphere_feeling_label: string;
    atmosphere_explanation: string | null;
    suggestion_critique: string | null;
    needs_prayer_care: boolean;
    prayer_request: string | null;
    contact_name: string | null;
    contact_info: string | null;
    is_reviewed: boolean;
    created_at_human: string;
    created_at_formatted: string;
}

export interface EventFeedbackTabPayload {
    feedback_pin: string | null;
    pin_expires_at: string | null;
    pin_expires_formatted: string | null;
    pin_expires_human: string | null;
    is_pin_active: boolean;
    feedback_url: string | null;
    summary: {
        total: number;
        unreviewed_count: number;
        prayer_care_count: number;
        critique_count: number;
    };
    items: FeedbackItem[];
}

export interface ReadyAttendanceEvent {
    id: string;
    title: string;
    event_type_name: string;
    event_date_formatted: string;
    location: string | null;
    present_count: number;
    attendance_url: string;
}

export interface ReadyFeedbackEvent {
    id: string;
    title: string;
    event_type_name: string;
    event_date_formatted: string;
    feedback_pin: string | null;
    is_pin_active: boolean;
    pin_expires_human: string | null;
    feedbacks_count: number;
    feedback_tab_url: string;
    guest_portal_url: string | null;
}

export interface MemberDirectoryItem {
    id: string;
    member_code: string;
    name: string;
    phone: string | null;
    whatsapp_url?: string | null;
    email: string | null;
    instagram_handle: string | null;
    instagram_url: string | null;
    district: string | null;
    sub_district: string | null;
    address: string | null;
    formatted_address: string | null;
    google_maps_url: string | null;
    birth_date: string | null;
    birth_date_formatted: string | null;
    joined_at: string | null;
    joined_at_formatted: string;
    wilayah_id: string | null;
    wilayah_name: string | null;
    family_care_id: string | null;
    family_care_name: string | null;
    primary_role: AppRoleValue;
    primary_role_label: string;
    roles: FormattedRole[];
    is_fu_team: boolean;
    is_leader_rayon_fc?: boolean;
    has_served_as_rayon_leader: boolean;
    is_leadership: boolean;
    is_whitelisted: boolean;
    is_active: boolean;
    has_password: boolean;
    is_pending_activation?: boolean;
    can_edit: boolean;
    can_reset_password: boolean;
    can_regenerate_activation?: boolean;
}

export interface HeadFeedbackWilayahSummary {
    wilayah_id: string;
    code: string;
    name: string;
    color_token: FcColorToken;
    total_feedbacks: number;
    positive_count: number;
    needs_attention_count: number;
    unreviewed_count: number;
    prayer_care_count: number;
    positive_word_pct: number;
    positive_atmosphere_pct: number;
}

export interface HeadFeedbackRayonSummary {
    family_care_id: string;
    code: string;
    name: string;
    wilayah_id: string | null;
    wilayah_code: string | null;
    wilayah_name: string | null;
    color_token: FcColorToken;
    total_feedbacks: number;
    unreviewed_count: number;
    needs_attention_count: number;
    critique_count: number;
    prayer_care_count: number;
    positive_word_pct: number;
    positive_atmosphere_pct: number;
}

export interface HeadFeedbackItem extends FeedbackItem {
    family_care_id: string;
    family_care_code: string;
    family_care_name: string;
    wilayah_id: string | null;
    wilayah_code: string | null;
    wilayah_name: string | null;
    color_token: FcColorToken;
}

export interface PaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
}

export interface PublicEventItem {
    id: string;
    title: string;
    status: 'published' | 'done';
    status_label: string;
    event_type_name: string;
    scheduled_at: string;
    event_date_formatted: string;
    poster_url: string | null;
    family_care_name: string;
    family_care_code: string;
    wilayah_name: string | null;
    color_token: FcColorToken;
}
