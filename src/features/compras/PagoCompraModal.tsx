"use client";
import { apiErrorMessage } from "@/lib/apiError";
import Dropdown, { DropdownOption } from "@/components/ui/Dropdown";


import { useEffect, useMemo, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import Grid from "@mui/material/Grid";

import { usePurchasePayments } from "@/hooks/compras/usePurchasePayments";
import { useCreatePagoCompra } from "@/hooks/compras/useCreatePurchasePayment";
import { useDeletePagoCompra } from "@/hooks/compras/useDeletePurchasePayment";

import { listBanks } from "@/services/sales/bank.api";
import { getPurchaseById } from "@/services/sales/purchase.api";

import type { Bank } from "@/types/bank";
import type { Purchase } from "@/types/purchase";
import { PurchasePayment } from "@/types/purchase";
import { useNotifications } from "@/components/providers/NotificationsProvider";
import DateInput from "@/components/ui/DateRangePicker/DateInput";

const money = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

type Props = {
    open: boolean;
    onClose: () => void;
    compra: Purchase | null;
    onPaid?: (compraId: number) => void;
};

export default function PagoCompraModal({ open, onClose, compra, onPaid }: Props) {
    const compraId = compra?.id ?? null;

    const [compraInfo, setCompraInfo] = useState<Purchase | null>(compra ?? null);
    useEffect(() => { setCompraInfo(compra ?? null); }, [compra, open]);

    const { items, loading, reload } = usePurchasePayments(compraId);
    const { create, loading: creating } = useCreatePagoCompra();
    const { remove, loading: deleting } = useDeletePagoCompra();
    const { success, error } = useNotifications();

    const [bancos, setBancos] = useState<Bank[]>([]);
    const [bancoId, setBancoId] = useState<number | "">("");
    const [monto, setMonto] = useState<string>("");
    const [fecha, setFecha] = useState<string>("");

    useEffect(() => { (async () => { try { setBancos(await listBanks(Date.now())); } catch { setBancos([]); } })(); }, []);
    useEffect(() => { setBancoId(""); setMonto(""); setFecha(""); }, [compraId, open]);

    const estadoColor = useMemo(() => {
        if (!compraInfo) return undefined;
        if ((compraInfo.balance ?? 0) > 0) return "bg-yellow-500/20 text-yellow-400";
        if (compraInfo.status.toLowerCase().includes("contado") || compraInfo.status.toLowerCase().includes("cancelada"))
            return "bg-emerald-500/20 text-emerald-400";
        return "bg-sky-500/20 text-sky-400";
    }, [compraInfo]);

    async function refreshCompra() {
        if (!compraId) return;
        try {
            const fresh = await getPurchaseById(compraId, Date.now());
            setCompraInfo(fresh);
        } catch { /* noop */ }
    }

    async function handleAbonar() {
        if (compraId == null) return;
        const num = Number(monto);
        if (!bancoId || !num || num <= 0) { error("Selecciona banco y un monto válido"); return; }
        try {
            await create({ purchase_id: compraId, bank_id: Number(bancoId), amount: num, created_at: fecha || undefined });
            success("Abono registrado");
            await reload();
            await refreshCompra();
            onPaid?.(compraId);
            setMonto("");
            setBancoId("");
        } catch (e: any) {
            error(apiErrorMessage(e) ?? "No fue posible registrar el pago");
        }
    }

    async function handleDelete(pago: PurchasePayment) {
        try {
            await remove(
                pago.id,
                Number(pago.purchase_id),
                Number(pago.amount_paid) || 0
            );

            success("Pago eliminado");
            await reload();
            await refreshCompra();
            if (compraId) onPaid?.(compraId);
        } catch (e: any) {
            error(apiErrorMessage(e) ?? "No fue posible eliminar el pago");
        }
    }

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="md"
            slotProps={{ paper: { sx: { borderRadius: 2, border: "1px solid var(--panel-border)", bgcolor: "var(--tg-card-bg)", color: "var(--tg-card-fg)", overflow: "visible" } } }}
        >
            <DialogTitle sx={{ fontWeight: 600, pb: 1.5 }}>
                {compraInfo ? `Pagos de la compra #${compraInfo.id}` : "Pagos"}
            </DialogTitle>

            <DialogContent sx={{ borderColor: "var(--panel-border)", overflow: "visible" }}>
                {compraInfo && (
                    <div className="mb-4 rounded-lg border border-tg p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div className="text-base font-semibold">{compraInfo.supplier}</div>
                                <div className="text-xs opacity-70">ID compra: {compraInfo.id}</div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${estadoColor}`}>
                                    {(compraInfo.balance ?? 0) > 0 ? "Compra crédito" : compraInfo.status}
                                </span>
                                <span className="px-2 py-1 rounded bg-black/10 text-xs">
                                    Total: {money.format(compraInfo.total)}
                                </span>
                                <span className="px-2 py-1 rounded bg-black/10 text-xs">
                                    Saldo: {money.format(compraInfo.balance ?? 0)}
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {(compraInfo?.balance ?? 0) > 0 ? (
                    <Stack gap={2} sx={{ mb: 3 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Registrar abono</Typography>
                        <Grid container spacing={2}>
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Dropdown aria-label="Banco"
                                    className="h-11 w-full rounded-md border border-tg bg-tg-card px-3 text-sm focus:outline-none"
                                    value={bancoId}
                                    onChange={(e) => setBancoId((e.target.value ? Number(e.target.value) : "") as any)}
                                >
                                    <DropdownOption value="">Selecciona banco</DropdownOption>
                                    {bancos.map((b) => (<DropdownOption key={b.id} value={b.id}>{b.name}</DropdownOption>))}
                                </Dropdown>
                            </Grid>
                            <Grid size={{ xs: 12, md: 3 }}>
                                <input
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    className="h-11 w-full rounded-md border border-tg bg-tg-card px-3 text-sm focus:outline-none"
                                    placeholder="Monto a abonar"
                                    value={monto}
                                    onChange={(e) => setMonto(e.target.value)}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 3 }}>
                                <DateInput
                                    className="h-11 w-full"
                                    placeholder="dd/mm/aaaa"
                                    value={fecha || undefined}
                                    onChange={(v) => setFecha(v ?? "")}
                                />
                            </Grid>
                            <Grid size={{ xs: 12, md: 2 }}>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    disabled={creating}
                                    onClick={handleAbonar}
                                    sx={{ height: 44, textTransform: "none", bgcolor: "var(--tg-primary)", color: "var(--tg-primary-fg)", "&:hover": { bgcolor: "color-mix(in srgb, var(--tg-primary) 88%, black 12%)" } }}
                                >
                                    {creating ? "Guardando…" : "Abonar"}
                                </Button>
                            </Grid>
                        </Grid>
                    </Stack>
                ) : (
                    <Typography variant="body2" sx={{ mb: 2, opacity: 0.8 }}>Esta compra no tiene saldo pendiente.</Typography>
                )}

                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Historial de pagos</Typography>
                <div className="rounded-md border border-tg overflow-hidden">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-[var(--table-head-bg)] text-[var(--table-head-fg)]">
                                <th className="px-3 py-2 text-left">Fecha</th>
                                <th className="px-3 py-2 text-left">Banco</th>
                                <th className="px-3 py-2 text-right">Monto</th>
                                <th className="px-3 py-2 text-center w-[64px]">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                    <tr key={i} className="border-t border-tg">
                                        {Array.from({ length: 4 }).map((__, j) => (
                                            <td key={j} className="px-3 py-2">
                                                <div className="h-4 w-full animate-pulse rounded bg-black/10 dark:bg-white/10" />
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-3 py-6 text-center text-tg-muted">Sin pagos registrados</td>
                                </tr>
                            ) : (
                                items.map((p) => (
                                    <tr key={p.id} className="border-t border-tg">
                                        <td className="px-3 py-2">{new Date(p.created_at).toLocaleString()}</td>
                                        <td className="px-3 py-2">{p.bank}</td>
                                        <td className="px-3 py-2 text-right">{money.format(p.amount_paid)}</td>
                                        <td className="px-2 py-1 text-center">
                                            <Tooltip title="Eliminar" arrow>
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => handleDelete(p)}
                                                        disabled={deleting}
                                                        sx={{ color: "var(--tg-primary)", borderRadius: "9999px", "&:hover": { backgroundColor: "color-mix(in srgb, var(--tg-primary) 22%, transparent)" } }}
                                                    >
                                                        <DeleteOutlineIcon fontSize="small" />
                                                    </IconButton>
                                                </span>
                                            </Tooltip>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2 }}>
                <Button onClick={onClose} sx={{ textTransform: "none", color: "var(--tg-muted)" }}>Cerrar</Button>
            </DialogActions>
        </Dialog>
    );
}
