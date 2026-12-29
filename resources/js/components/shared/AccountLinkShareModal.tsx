import {
    Check,
    CheckCircle2,
    Clock,
    Copy,
    MessageCircle,
} from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import type { ActivationInvitePayload } from '@/types';

interface AccountLinkShareModalProps {
    invite: ActivationInvitePayload | null;
    onClose: () => void;
}

export function AccountLinkShareModal({
    invite,
    onClose,
}: AccountLinkShareModalProps): React.ReactElement {
    const [copied, setCopied] = React.useState(false);

    React.useEffect(() => {
        setCopied(false);
    }, [invite?.activation_url]);

    const isReset = invite?.purpose === 'password_reset';
    const validityLabel = invite?.validity_label ?? (isReset ? '1 jam' : '24 jam');

    const handleCopy = async (): Promise<void> => {
        if (!invite) return;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(invite.activation_url);
            } else {
                const temp = document.createElement('textarea');
                temp.value = invite.activation_url;
                temp.style.position = 'fixed';
                temp.style.opacity = '0';
                document.body.appendChild(temp);
                temp.focus();
                temp.select();
                document.execCommand('copy');
                document.body.removeChild(temp);
            }
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    const handleOpenChange = (open: boolean): void => {
        if (!open) {
            setCopied(false);
            onClose();
        }
    };

    return (
        <Dialog open={invite !== null} onOpenChange={handleOpenChange}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <CheckCircle2
                            className="h-5 w-5 shrink-0 text-emerald-600"
                            aria-hidden="true"
                        />
                        <span>
                            {isReset
                                ? 'Link Reset Kata Sandi Siap Dibagikan'
                                : 'Link Aktivasi Siap Dibagikan'}
                        </span>
                    </DialogTitle>
                    <DialogDescription>
                        Kirim tautan sekali pakai ini kepada{' '}
                        <strong className="text-ink">{invite?.user_name}</strong> (
                        {invite?.role_label} · {invite?.member_code}) untuk{' '}
                        {isReset ? 'mengatur ulang kata sandi' : 'membuat kata sandi'} sendiri.
                    </DialogDescription>
                </DialogHeader>

                {invite && (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                                Berlaku <strong>{validityLabel}</strong> (hingga{' '}
                                {invite.expires_at_formatted}). Hanya dapat digunakan satu kali.
                            </span>
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="account-link-share-url"
                                className="text-xs text-muted-foreground"
                            >
                                {isReset ? 'Tautan Reset Kata Sandi' : 'Tautan Aktivasi Akun'}
                            </Label>
                            <input
                                id="account-link-share-url"
                                type="text"
                                readOnly
                                value={invite.activation_url}
                                onFocus={(e) => e.currentTarget.select()}
                                className="h-11 w-full rounded-lg border border-input bg-secondary/70 px-3 font-mono text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            />
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row">
                            <Button
                                type="button"
                                onClick={handleCopy}
                                className="h-11 flex-1 rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                            >
                                {copied ? (
                                    <>
                                        <Check className="h-4 w-4" aria-hidden="true" />
                                        <span>Tersalin</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="h-4 w-4" aria-hidden="true" />
                                        <span>
                                            {isReset ? 'Salin Link Reset' : 'Salin Link Aktivasi'}
                                        </span>
                                    </>
                                )}
                            </Button>
                            {invite.whatsapp_url && (
                                <Button
                                    asChild
                                    variant="outline"
                                    className="h-11 flex-1 rounded-lg text-sm font-medium"
                                >
                                    <a
                                        href={invite.whatsapp_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                        <span>Kirim via WhatsApp</span>
                                    </a>
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose}>
                        Tutup
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
