<?php

declare(strict_types=1);

use App\Http\Controllers\Attendance\AttendanceAnalyticsController;
use App\Http\Controllers\Auth\AccountActivationController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Calendar\CalendarController;
use App\Http\Controllers\Events\EventController;
use App\Http\Controllers\Events\EventRsvpController;
use App\Http\Controllers\Events\EventTypeController;
use App\Http\Controllers\Feedback\FeedbackDataController;
use App\Http\Controllers\Feedback\GuestFeedbackController;
use App\Http\Controllers\Head\BannerManagementController;
use App\Http\Controllers\Head\HeadDashboardController;
use App\Http\Controllers\Head\HeadFeedbackAnalyticsController;
use App\Http\Controllers\Head\WilayahManagementController;
use App\Http\Controllers\InternalMeetings\InternalMeetingController;
use App\Http\Controllers\Lead\LeadDashboardController;
use App\Http\Controllers\Members\MemberManagementController;
use App\Http\Controllers\Profile\UserProfileController;
use App\Http\Controllers\Wilayah\RayonManagementController;
use App\Http\Controllers\Wilayah\WilayahDashboardController;
use App\Http\Controllers\Wilayah\WilayahFeedbackAnalyticsController;
use App\Http\Middleware\EnsureCanAccessEvents;
use App\Http\Middleware\EnsureCanManageMembers;
use App\Http\Middleware\EnsureHeadDepartFc;
use App\Http\Middleware\EnsureLeaderFc;
use App\Http\Middleware\EnsureLeaderWilayahOrHead;
use App\Http\Middleware\EnsureWhitelistedActiveUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// 1. Root entrypoint redirects based on authenticated role priority
Route::get('/', static function (Request $request) {
    $user = $request->user();
    if ($user !== null) {
        $user->loadMissing('roles');

        return redirect()->route($user->defaultHomeRouteName());
    }

    return redirect()->route('login');
})->name('home');

// 2. Public 100% Anonymous Feedback Portal
Route::prefix('feedback')->name('feedback.')->group(function (): void {
    Route::get('/', [GuestFeedbackController::class, 'index'])->name('index');
    Route::post('/verify-pin', [GuestFeedbackController::class, 'verifyPin'])
        ->middleware('throttle:15,1')
        ->name('verify-pin');
    Route::post('/', [GuestFeedbackController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('store');
});

// 2b. One-Time Account Activation Links (public, rate-limited; handles logged-in conflict gracefully)
Route::prefix('activate')->name('activation.')->group(function (): void {
    Route::get('/{token}', [AccountActivationController::class, 'show'])
        ->middleware('throttle:30,1')
        ->name('show');
    Route::post('/{token}', [AccountActivationController::class, 'store'])
        ->middleware('throttle:15,1')
        ->name('store');
    Route::post('/{token}/logout', [AccountActivationController::class, 'logoutForActivation'])
        ->middleware(['auth', 'throttle:15,1'])
        ->name('logout');
});

// 2c. One-Time Password Reset Links (public, rate-limited; 1-hour expiry)
Route::prefix('reset-password')->name('password-reset.')->group(function (): void {
    Route::get('/{token}', [PasswordResetLinkController::class, 'show'])
        ->middleware('throttle:30,1')
        ->name('show');
    Route::post('/{token}', [PasswordResetLinkController::class, 'store'])
        ->middleware('throttle:15,1')
        ->name('store');
    Route::post('/{token}/logout', [PasswordResetLinkController::class, 'logoutForReset'])
        ->middleware(['auth', 'throttle:15,1'])
        ->name('logout');
});

// 3. Authenticated & Whitelisted Routes
Route::middleware(['auth', EnsureWhitelistedActiveUser::class])->group(function (): void {
    // Head Depart FC Command Center & Wilayah Management
    Route::middleware(EnsureHeadDepartFc::class)->prefix('head')->name('head.')->group(function (): void {
        Route::get('/', HeadDashboardController::class)->name('dashboard');
        Route::get('/feedback', HeadFeedbackAnalyticsController::class)->name('feedback.index');
        Route::get('/banners', [BannerManagementController::class, 'index'])->name('banners.index');
        Route::post('/banners', [BannerManagementController::class, 'store'])->name('banners.store');
        Route::post('/banners/{banner}/update', [BannerManagementController::class, 'update'])->name('banners.update');
        Route::delete('/banners/{banner}', [BannerManagementController::class, 'destroy'])->name('banners.destroy');
        Route::post('/wilayahs', [WilayahManagementController::class, 'store'])->name('wilayahs.store');
        Route::patch('/wilayahs/{wilayah}', [WilayahManagementController::class, 'update'])->name('wilayahs.update');
        Route::post('/wilayahs/{wilayah}/leaders', [WilayahManagementController::class, 'assignLeader'])->name('wilayahs.leaders.assign');
        Route::delete('/wilayahs/{wilayah}/leaders/{leader}', [WilayahManagementController::class, 'revokeLeader'])->name('wilayahs.leaders.revoke');
        Route::post('/wilayahs/{wilayah}/leaders/{leader}/reset-password', [WilayahManagementController::class, 'resetLeaderPassword'])->name('wilayahs.leaders.reset-password');
    });

    // Wilayah FC Dashboard & Rayon Management (Leader Wilayah FC own Wilayah + Head Depart FC with switcher)
    Route::middleware(EnsureLeaderWilayahOrHead::class)->prefix('wilayah')->name('wilayah.')->group(function (): void {
        Route::get('/', WilayahDashboardController::class)->name('dashboard');
        Route::get('/feedback', WilayahFeedbackAnalyticsController::class)->name('feedback');
        Route::post('/rayons', [RayonManagementController::class, 'store'])->name('rayons.store');
        Route::patch('/rayons/{rayon}', [RayonManagementController::class, 'update'])->name('rayons.update');
        Route::post('/rayons/{rayon}/leaders', [RayonManagementController::class, 'assignLeader'])->name('rayons.leaders.assign');
        Route::delete('/rayons/{rayon}/leaders/{leader}', [RayonManagementController::class, 'revokeLeader'])->name('rayons.leaders.revoke');
        Route::post('/rayons/{rayon}/leaders/{leader}/reset-password', [RayonManagementController::class, 'resetLeaderPassword'])->name('rayons.leaders.reset-password');
    });

    // Lead Rayon FC Dashboard (Leader Rayon FC own Rayon; Leader Wilayah FC & Head Depart FC with switcher)
    Route::get('/lead', LeadDashboardController::class)->name('lead.dashboard');

    // Tiered Member Directory (Head: All; Leader Wilayah: Own Wilayah; Leader Rayon: Own Rayon)
    Route::middleware(EnsureCanManageMembers::class)->group(function (): void {
        Route::get('/members', [MemberManagementController::class, 'index'])->name('members.index');
        Route::post('/members', [MemberManagementController::class, 'store'])->name('members.store');
        Route::patch('/members/{member}', [MemberManagementController::class, 'update'])->name('members.update');
        Route::post('/members/{member}/reset-password', [MemberManagementController::class, 'resetPassword'])->name('members.reset-password');
        Route::post('/members/{member}/activation-link', [MemberManagementController::class, 'regenerateActivationLink'])->name('members.activation-link');
        Route::delete('/members/{member}', [MemberManagementController::class, 'destroy'])->name('members.destroy');
    });

    // Home Shelf, Events List/Read & Authenticated RSVP
    Route::middleware(EnsureCanAccessEvents::class)->group(function (): void {
        Route::get('/home', [EventController::class, 'home'])->name('home.index');
        Route::get('/events', [EventController::class, 'index'])->name('events.index');
        Route::get('/events/all', static fn (Request $request) => redirect()->route('events.index', $request->query()))->name('events.all');
        Route::get('/events/create', [EventController::class, 'create'])
            ->middleware(EnsureLeaderFc::class)
            ->name('events.create');
        Route::get('/events/{event}', [EventController::class, 'show'])->whereUuid('event')->name('events.show');
        Route::put('/events/{event}/rsvp', [EventRsvpController::class, 'update'])->whereUuid('event')->name('events.rsvp.update');
        Route::delete('/events/{event}/rsvp', [EventRsvpController::class, 'destroy'])->whereUuid('event')->name('events.rsvp.destroy');
    });

    // Dedicated Monthly Calendar (Head, Leader Wilayah, Leader Rayon only)
    Route::get('/calendar', CalendarController::class)->name('calendar.index');

    // Meet Internal (Rapat Leader) — separated from FC Events & Analytics
    Route::prefix('internal-meetings')->name('internal-meetings.')->group(function (): void {
        Route::get('/', [InternalMeetingController::class, 'index'])->name('index');
        Route::get('/create', [InternalMeetingController::class, 'create'])->name('create');
        Route::post('/', [InternalMeetingController::class, 'store'])->name('store');
        Route::get('/{internalMeeting}', [InternalMeetingController::class, 'show'])->whereUuid('internalMeeting')->name('show');
        Route::patch('/{internalMeeting}', [InternalMeetingController::class, 'update'])->whereUuid('internalMeeting')->name('update');
        Route::patch('/{internalMeeting}/status', [InternalMeetingController::class, 'updateStatus'])->whereUuid('internalMeeting')->name('status');
        Route::post('/{internalMeeting}/attendance', [InternalMeetingController::class, 'saveAttendance'])->whereUuid('internalMeeting')->name('attendance.store');
        Route::delete('/{internalMeeting}', [InternalMeetingController::class, 'destroy'])->whereUuid('internalMeeting')->name('destroy');
    });

    // Leader Rayon FC Operational Routes (Strictly own Rayon only)
    Route::middleware(EnsureLeaderFc::class)->group(function (): void {
        // Events CRUD, Media & Attendance Check-in
        Route::post('/events', [EventController::class, 'store'])->name('events.store');
        Route::patch('/events/{event}', [EventController::class, 'update'])->name('events.update');
        Route::post('/events/{event}/update', [EventController::class, 'update'])->name('events.update.post');
        Route::patch('/events/{event}/status', [EventController::class, 'updateStatus'])->name('events.status.update');
        Route::delete('/events/{event}', [EventController::class, 'destroy'])->name('events.destroy');
        Route::post('/events/{event}/photos', [EventController::class, 'uploadPhotos'])->name('events.photos.store');
        Route::delete('/events/{event}/photos/{photo}', [EventController::class, 'destroyPhoto'])->name('events.photos.destroy');
        Route::post('/events/{event}/attendance', [EventController::class, 'saveAttendance'])->name('events.attendance.store');
        Route::delete('/events/{event}/attendance/{user}', [EventController::class, 'destroyAttendance'])->name('events.attendance.destroy');
        Route::post('/events/{event}/participants/quick', [EventController::class, 'quickAddParticipant'])->name('events.participants.quick');

        // Dynamic Event Types
        Route::post('/event-types', [EventTypeController::class, 'store'])->name('event-types.store');
        Route::patch('/event-types/{eventType}', [EventTypeController::class, 'update'])->name('event-types.update');
        Route::delete('/event-types/{eventType}', [EventTypeController::class, 'destroy'])->name('event-types.destroy');

        // Attendance Analytics & Ready-to-Attend Events
        Route::get('/attendance', AttendanceAnalyticsController::class)->name('attendance.index');

        // Feedback Data, Ready-to-Feedback Events, PIN & Triage
        Route::get('/feedback-data', [FeedbackDataController::class, 'index'])->name('feedback.data');
        Route::post('/events/{event}/feedback/regenerate-pin', [FeedbackDataController::class, 'regeneratePin'])->name('events.feedback.regenerate-pin');
        Route::post('/events/{event}/feedback/expire-pin', [FeedbackDataController::class, 'expirePin'])->name('events.feedback.expire-pin');
        Route::patch('/feedback-data/{feedback}/toggle-review', [FeedbackDataController::class, 'toggleReview'])->name('feedback.toggle-review');
    });

    // Vision & Mission + Profile (all authenticated roles)
    Route::get('/visi-misi', [UserProfileController::class, 'visionMission'])->name('vision-mission.show');
    Route::get('/profile', [UserProfileController::class, 'show'])->name('profile.show');
    Route::patch('/profile/info', [UserProfileController::class, 'updateInfo'])->name('profile.update-info');
    Route::put('/profile/password', [UserProfileController::class, 'updatePassword'])->name('profile.update-password');
    Route::post('/profile/avatar', [UserProfileController::class, 'updateAvatar'])->name('profile.update-avatar');
    Route::delete('/profile/avatar', [UserProfileController::class, 'destroyAvatar'])->name('profile.destroy-avatar');
});

require __DIR__.'/auth.php';
