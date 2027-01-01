import { useForm } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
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

export interface PromoteParticipantTarget {
    id: string;
    name: string;
    phone?: string | null;
}

interface PromoteParticipantModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    target: PromoteParticipantTarget | null;
    onSuccess?: () => void;
}

export function PromoteParticipantModal({
    open,
    onOpenChange,
    target,
    onSuccess,
}: PromoteParticipantModalProps): React.ReactElement {
    const form = useForm({
        phone: '',
    });

    const hasExistingPhone = Boolean(target?.phone && target.phone.trim() !== '');

    React.useEffect(() => {
        if (open && target) {
            form.setData('phone', target.phone ?? '');
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, target?.id]);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
        e.preventDefault();
        if (!target) return;

        form.post(route('members.promote', target.id), {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                onSuccess?.();
            },
        });
    };

    const formErrors = form.errors as Record<string, string | undefined>;
    const errorMessage = formErrors.phone ?? formErrors.family_care_id;

    return (
        <Dialog open={open && target !== null} onOpenChange={onOpenChange}>
            <DialogContent mobileSheet className="sm:max-w-md">
                {target && (
                    <>
                        <DialogHeader className="text-left">
                            <DialogTitle>Jadikan Member FC</DialogTitle>
                            <DialogDescription>
                                {hasExistingPhone ? (
                                    <>
                                        Promosikan <strong className="text-ink">{target.name}</strong>{' '}
                                        menjadi Member FC? Link aktivasi akun 24 jam akan dibuat
                                        otomatis.
                                    </>
                                ) : (
                                    <>
                                        Masukkan nomor WhatsApp{' '}
                                        <strong className="text-ink">{target.name}</strong> untuk
                                        membuat akses login dan link aktivasi akun 24 jam.
                                    </>
                                )}
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {hasExistingPhone ? (
                                <div className="space-y-1.5">
                                    <div className="rounded-lg bg-secondary/85 px-3.5 py-2.5 text-xs text-muted-foreground">
                                        Nomor WhatsApp terdaftar:{' '}
                                        <span className="font-mono font-medium tabular-nums text-ink">
                                            {target.phone}
                                        </span>
                                    </div>
                                    <InputError message={errorMessage} />
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    <Label htmlFor="promote-phone">Nomor WhatsApp</Label>
                                    <Input
                                        id="promote-phone"
                                        type="tel"
                                        required
                                        autoFocus
                                        placeholder="08xxxxxxxxxx"
                                        value={form.data.phone}
                                        onChange={(e) => form.setData('phone', e.target.value)}
                                        className="h-11 bg-card text-base sm:h-10 sm:text-sm"
                                    />
                                    <InputError message={errorMessage} />
                                </div>
                            )}

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => onOpenChange(false)}
                                    disabled={form.processing}
                                    className="h-11 w-full rounded-lg sm:h-10 sm:w-auto"
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                    className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 sm:h-10 sm:w-auto"
                                >
                                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                                    <span>
                                        {form.processing
                                            ? 'Memproses...'
                                            : hasExistingPhone
                                              ? 'Ya, Jadikan Member'
                                              : 'Simpan & Jadikan Member'}
                                    </span>
                                </Button>
                            </DialogFooter>
                        </form>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
