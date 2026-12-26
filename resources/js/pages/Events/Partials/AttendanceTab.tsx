import { router, useForm } from '@inertiajs/react';
import { Check, Search, UserPlus, Users, X } from 'lucide-react';
import * as React from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { AttendanceMemberItem, AttendanceSummaryCounts } from '@/types';

interface AttendanceTabProps {
    eventId: string;
    members: AttendanceMemberItem[];
    summary: AttendanceSummaryCounts;
    isReadOnly?: boolean;
}

export function AttendanceTab({
    eventId,
    members = [],
    summary,
    isReadOnly = false,
}: AttendanceTabProps): React.ReactElement {
    const [searchQuery, setSearchQuery] = React.useState('');
    const [pendingUserId, setPendingUserId] = React.useState<string | null>(null);
    const [guestModalOpen, setGuestModalOpen] = React.useState(false);

    const guestForm = useForm({
        name: '',
        phone: '',
        birth_date: '',
        mark_present: true,
    });

    const trimmed = searchQuery.trim().toLowerCase();
    const searchResults = React.useMemo(() => {
        if (trimmed === '') return [];
        return members.filter(
            (m) =>
                m.name.toLowerCase().includes(trimmed) ||
                (m.phone ?? '').toLowerCase().includes(trimmed) ||
                m.member_code.toLowerCase().includes(trimmed),
        );
    }, [members, trimmed]);

    const presentMembers = React.useMemo(
        () => members.filter((m) => m.status === 'present'),
        [members],
    );

    const handleMarkPresent = (userId: string): void => {
        setPendingUserId(userId);
        router.post(
            route('events.attendance.store', eventId),
            { records: [{ user_id: userId, status: 'present' }] },
            {
                preserveScroll: true,
                onSuccess: () => setSearchQuery(''),
                onFinish: () => setPendingUserId(null),
            },
        );
    };

    const handleCancel = (userId: string): void => {
        setPendingUserId(userId);
        router.delete(route('events.attendance.destroy', { event: eventId, user: userId }), {
            preserveScroll: true,
            onFinish: () => setPendingUserId(null),
        });
    };

    const handleQuickAddGuest = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        guestForm.post(route('events.participants.quick', eventId), {
            preserveScroll: true,
            onSuccess: () => {
                setGuestModalOpen(false);
                guestForm.reset('name', 'phone', 'birth_date');
                setSearchQuery('');
            },
        });
    };

    return (
        <div className="space-y-6">
            {isReadOnly ? (
                <div className="rounded-xl bg-secondary px-4 py-3 text-xs text-muted-foreground">
                    Acara sudah berstatus <strong>Done</strong> dan terkunci permanen. Catatan kehadiran bersifat arsip.
                </div>
            ) : (
                <div className="space-y-4 rounded-xl bg-secondary/85 p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="font-heading text-base font-semibold text-ink">
                                Catat Kehadiran Anggota
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                Ketik nama atau HP untuk check-in 1-klik
                            </p>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                if (searchQuery.trim() !== '') {
                                    guestForm.setData('name', searchQuery.trim());
                                }
                                guestForm.clearErrors();
                                setGuestModalOpen(true);
                            }}
                            className="h-11 w-full rounded-lg bg-card sm:h-10 sm:w-auto"
                        >
                            <UserPlus className="h-4 w-4" />
                            <span>Tambah Tamu Baru</span>
                        </Button>
                    </div>

                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari nama, ID, atau HP"
                            className="h-11 rounded-lg bg-card pl-9 text-base sm:text-sm"
                            autoComplete="off"
                        />
                    </div>

                    {trimmed !== '' && (
                        <div className="divide-y divide-border/80 rounded-lg bg-card">
                            {searchResults.length === 0 ? (
                                <div className="flex flex-col items-center justify-between gap-3 px-4 py-4 text-center sm:flex-row sm:text-left">
                                    <div>
                                        <p className="text-sm font-medium text-ink">
                                            &ldquo;{searchQuery.trim()}&rdquo; belum terdaftar di FC ini.
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Daftarkan sebagai tamu baru (Participant) agar langsung tercatat hadir.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => {
                                            guestForm.setData('name', searchQuery.trim());
                                            guestForm.clearErrors();
                                            setGuestModalOpen(true);
                                        }}
                                        className="w-full sm:w-auto"
                                    >
                                        <UserPlus className="h-4 w-4" />
                                        <span>Daftarkan Tamu</span>
                                    </Button>
                                </div>
                            ) : (
                                searchResults.map((member) => {
                                    const isPresent = member.status === 'present';
                                    const isBusy = pendingUserId === member.user_id;

                                    return (
                                        <div
                                            key={member.user_id}
                                            className="flex items-center justify-between gap-3 px-4 py-3"
                                        >
                                            <div className="min-w-0">
                                                <div className="truncate text-sm font-medium text-ink">
                                                    {member.name}
                                                </div>
                                                <div className="text-xs tabular-nums text-muted-foreground">
                                                    {member.role_label}
                                                    {member.phone ? ` · ${member.phone}` : ''}
                                                </div>
                                            </div>

                                            {isPresent ? (
                                                <div className="flex items-center gap-2">
                                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                                        <Check className="h-4 w-4" />
                                                        Hadir
                                                    </span>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        disabled={isBusy}
                                                        onClick={() => handleCancel(member.user_id)}
                                                        aria-label={`Batalkan kehadiran ${member.name}`}
                                                        className="h-10 w-10 p-0 text-muted-foreground hover:text-rose-600 sm:h-9 sm:w-9"
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    disabled={isBusy}
                                                    onClick={() => handleMarkPresent(member.user_id)}
                                                    className="h-11 rounded-lg bg-primary px-4 text-primary-foreground hover:bg-[#6534C4] sm:h-9"
                                                >
                                                    <Check className="h-4 w-4" />
                                                    <span>{isBusy ? '...' : 'Hadir'}</span>
                                                </Button>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Checked-in list */}
            <section className="space-y-3">
                <div className="flex items-center justify-between border-b border-border/80 pb-3">
                    <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-primary" />
                        <h4 className="font-heading text-sm font-semibold text-ink">
                            Daftar Hadir Pertemuan
                        </h4>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-emerald-700">
                        {summary.present} Hadir
                    </span>
                </div>

                {presentMembers.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                        Belum ada yang tercatat hadir. Gunakan kolom pencarian di atas untuk check-in cepat.
                    </p>
                ) : (
                    <div className="divide-y divide-border/70">
                        {presentMembers.map((member) => (
                            <div
                                key={member.user_id}
                                className="flex items-center justify-between gap-3 py-3"
                            >
                                <div className="min-w-0">
                                    <div className="truncate text-sm font-medium text-ink">
                                        {member.name}
                                    </div>
                                    <div className="text-xs tabular-nums text-muted-foreground">
                                        <span>{member.role_label}</span>
                                        {member.checked_in_at_formatted && (
                                            <span className="font-mono">
                                                {' '}
                                                · {member.checked_in_at_formatted}
                                            </span>
                                        )}
                                        {member.phone && (
                                            <span className="font-mono"> · {member.phone}</span>
                                        )}
                                    </div>
                                </div>

                                {!isReadOnly && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        disabled={pendingUserId === member.user_id}
                                        onClick={() => handleCancel(member.user_id)}
                                        className="h-10 shrink-0 rounded-lg text-xs text-muted-foreground hover:bg-rose-50 hover:text-rose-600 sm:h-9"
                                    >
                                        <X className="h-4 w-4" />
                                        <span>Batalkan</span>
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Quick-Add Walk-in Participant Modal (Name, Phone, Birth Date) */}
            <Dialog open={guestModalOpen} onOpenChange={setGuestModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Tambah Tamu Baru (Participant)</DialogTitle>
                        <DialogDescription>
                            Tamu baru otomatis didaftarkan sebagai <strong>Participant</strong> dan langsung dicatat hadir pada pertemuan ini.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleQuickAddGuest} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="guest-name">Nama Lengkap</Label>
                            <Input
                                id="guest-name"
                                required
                                value={guestForm.data.name}
                                onChange={(e) => guestForm.setData('name', e.target.value)}
                                placeholder="Contoh: Bella Anastasia"
                            />
                            <InputError message={guestForm.errors.name} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="guest-phone">Nomor HP / WhatsApp (Opsional)</Label>
                            <Input
                                id="guest-phone"
                                value={guestForm.data.phone}
                                onChange={(e) => guestForm.setData('phone', e.target.value)}
                                placeholder="081234567890"
                            />
                            <InputError message={guestForm.errors.phone} />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="guest-birth-date">Tanggal Lahir (Opsional)</Label>
                            <Input
                                id="guest-birth-date"
                                type="date"
                                value={guestForm.data.birth_date}
                                onChange={(e) => guestForm.setData('birth_date', e.target.value)}
                            />
                            <InputError message={guestForm.errors.birth_date} />
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setGuestModalOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={guestForm.processing}>
                                {guestForm.processing ? 'Mendaftarkan...' : 'Daftarkan & Catat Hadir'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
