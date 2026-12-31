// hooks/transactions/TransactionsPage.tsx (o tu ruta actual)
"use client";
import { apiErrorMessage } from "@/lib/apiError";
import MobilePagination from "@/components/ui/MobilePagination";
import Dropdown, { DropdownOption } from "@/components/ui/Dropdown";


import { useEffect, useMemo, useState, CSSProperties } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { MaterialIcon } from "@/components/ui/material-icon";

import { useTransactions } from "@/hooks/transacciones/useTransacciones";
import { useDeleteTransaction } from "@/hooks/transacciones/useDeleteTransaccion";
import { useCreateTransaction } from "@/hooks/transacciones/useCreateTransaccion";
import { useNotifications } from "@/components/providers/NotificationsProvider";
import NewTransactionModal from "@/features/transacciones/NuevaTransaccionModal";
import DateRangePicker from "@/components/ui/DateRangePicker/DateRangePicker";
import type { DateRange } from "react-day-picker";
import type { TransactionCreate, TransactionView } from "@/types/transaction";
import ExtractoBancarioModal from "@/features/transacciones/ExtractoBancarioModal";
import ModalOverlay from "@/components/ui/ModalOverlay";

const FRAME_BG = "color-mix(in srgb, var(--tg-bg) 90%, #fff 3%)";
const OUTER_BG = "color-mix(in srgb, var(--tg-bg) 55%, #000 45%)";
const INNER_BG = "color-mix(in srgb, var(--tg-bg) 95%, #fff 2%)";
const PILL_BG = "color-mix(in srgb, var(--tg-card-bg) 60%, #000 40%)";
const ACTION_BG = "color-mix(in srgb, var(--tg-primary) 28%, transparent)";
const ACTION_BG_DISABLED = "color-mix(in srgb, var(--tg-card-bg) 75%, #000 25%)";
const BORDER = "var(--tg-border)";
const pill = "min-w-[90px] h-8 px-2.5 rounded-md grid place-items-center text-[13px] text-white/90 border";

const actionBtn =
    "tap-target h-8 w-8 grid place-items-center rounded-full text-[var(--tg-primary)] hover:opacity-90 focus:outline-none focus-visible:ring-0";

const datePickerSxDesktop = "w-[130px] md:w-[210px]";
const datePickerSxMobile = "flex-1";

const money = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const clip = (s?: string | null, n = 28) => (s ?? "—").length > n ? (s as string).slice(0, n).trimEnd() + "…" : (s ?? "—");
const SKELETON_COUNT = 8;

function Dot({ auto }: { auto: boolean }) {
    const color = auto ? "#ef4444" : "var(--tg-primary)";
    return <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: color }} />;
}

const GRID_COLS = "30px 200px 160px 150px 1fr 160px 40px";
const HEADER_COLS = "30px 200px 160px 150px 1fr 160px 50px";
function HeaderRow() {
    return (
        <div className="hidden sm:grid items-center gap-4 mb-2 font-extrabold mx-2" style={{ gridTemplateColumns: HEADER_COLS }}>
            <span />
            <span className="text-white">Banco</span>
            <span className="text-white text-center">Tipo</span>
            <span className="text-white text-center">Monto</span>
            <span className="text-white text-center">Descripción</span>
            <span className="text-white text-center">Fecha</span>
            <span />
        </div>
    );
}

/** Cambiado: onDelete recibe la transacción completa */
function TxRow({ r, onDelete }: { r: TransactionView; onDelete: (tx: TransactionView) => void }) {
    const isAuto = !!r.is_auto;
    return (
        <div className="relative rounded-xl border shadow-sm" style={{ background: OUTER_BG, borderColor: BORDER }}>
            <div className="hidden sm:block mx-1.5 my-2 rounded-md px-3 py-2.5" style={{ background: INNER_BG }}>
                <div className="grid items-center gap-4" style={{ gridTemplateColumns: GRID_COLS }}>
                    <div className="grid place-items-center"><Dot auto={isAuto} /></div>
                    <div className="text-[13px] text-white/90 truncate">{clip(r.bank, 36)}</div>
                    <div className={pill} style={{ background: PILL_BG, borderColor: BORDER }}>{clip(r.type_str, 18)}</div>
                    <div className={`${pill} font-semibold text-right`} style={{ background: PILL_BG, borderColor: BORDER }}>
                        {money.format(r.amount)}
                    </div>
                    <div
                        className="min-w-0 rounded-md border px-3 h-8 grid place-items-center text-[13px] text-white/90"
                        style={{ background: PILL_BG, borderColor: BORDER }}
                        title={r.description || "—"}
                    >
                        <span className="w-full truncate text-center">{clip(r.description, 64)}</span>
                    </div>
                    <div className={`${pill} text-center`} style={{ background: PILL_BG, borderColor: BORDER }}>
                        {format(new Date(r.created_at), "dd MMM yyyy", { locale: es })}
                    </div>
                    <div className="flex items-stretch gap-3">
                        <button
                            className={`${actionBtn} ${isAuto ? "hover:opacity-100" : ""}`}
                            style={{ background: isAuto ? ACTION_BG_DISABLED : ACTION_BG, color: isAuto ? "rgba(255,255,255,0.45)" : "var(--tg-primary)" }}
                            aria-label="eliminar"
                            title={isAuto ? "Automática: no se puede eliminar" : "Eliminar"}
                            disabled={isAuto}
                            onClick={() => !isAuto && onDelete(r)}
                        >
                            <MaterialIcon name="delete" size={18} className={isAuto ? "text-white/40" : undefined} />
                        </button>
                    </div>
                </div>
            </div>

            {/* móvil */}
            <div className="sm:hidden mx-2.5 my-3 rounded-md px-3 py-2 min-h-[84px]" style={{ background: INNER_BG }}>
                <div className="flex items-start gap-3">
                    <Dot auto={isAuto} />
                    <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2 min-w-0">
                            <span className={`${pill} !h-6 !min-w-[64px] !text-[12px]`} style={{ background: PILL_BG, borderColor: BORDER }}>
                                {clip(r.type_str, 18)}
                            </span>
                            <span className="text-sm font-extrabold tracking-wide truncate">{r.bank}</span>
                        </div>
                        <div className="mt-1 grid grid-cols-3 gap-2">
                            <div className="rounded-md border px-2 py-1 text-center text-[12px]" style={{ background: PILL_BG, borderColor: BORDER }}>
                                <div className="uppercase opacity-70">Monto</div>
                                <div className="font-semibold">{money.format(r.amount)}</div>
                            </div>
                            <div className="rounded-md border px-2 py-1 col-span-2 text-[12px]" style={{ background: PILL_BG, borderColor: BORDER }}>
                                <div className="uppercase opacity-70 text-center sm:text-left">Descripción</div>
                                <div className="font-medium whitespace-nowrap overflow-hidden text-ellipsis text-center sm:text-left">
                                    {clip(r.description, 48)}
                                </div>
                            </div>
                        </div>
                        <div className="mt-1 text-[12px] opacity-80">
                            {format(new Date(r.created_at), "dd MMM yyyy", { locale: es })}
                        </div>
                    </div>
                    <div className="ml-2 grid place-items-center self-stretch shrink-0">
                        <button
                            className={`${actionBtn} ${isAuto ? "hover:opacity-100" : ""}`}
                            style={{ background: isAuto ? ACTION_BG_DISABLED : ACTION_BG, color: isAuto ? "rgba(255,255,255,0.45)" : "var(--tg-primary)" }}
                            aria-label="eliminar"
                            title={isAuto ? "Automática: no se puede eliminar" : "Eliminar"}
                            disabled={isAuto}
                            onClick={() => !isAuto && onDelete(r)}
                        >
                            <MaterialIcon name="delete" size={18} className={isAuto ? "text-white/40" : undefined} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/** Modal de confirmación headless */
function ConfirmDeleteModal({
    open,
    tx,
    loading,
    onCancel,
    onConfirm,
}: {
    open: boolean;
    tx: TransactionView | null;
    loading: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    if (!open || !tx) return null;
    return (
        <ModalOverlay open={open} onClose={onCancel}>
            <div className="relative w-[92vw] max-w-md rounded-xl border shadow-xl p-4 sm:p-5"
                style={{ background: "var(--tg-card-bg)", borderColor: "var(--tg-border)" }}
                role="dialog" aria-modal="true">
                <div className="flex items-start gap-3">
                    <div className="h-9 w-9 grid place-items-center rounded-full bg-[color-mix(in_srgb,var(--tg-primary)_22%,#000)]">
                        <MaterialIcon name="warning" size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-base font-extrabold mb-1">Confirmar eliminación</h3>
                        <p className="text-sm text-white/80">
                            ¿Eliminar la transacción manual de <b>{tx.bank}</b> por <b>{money.format(tx.amount)}</b>?
                        </p>
                        {!!tx.description && (
                            <p className="mt-1 text-xs text-white/60 truncate" title={tx.description}>
                                {tx.description}
                            </p>
                        )}
                    </div>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                    <button
                        onClick={onCancel}
                        className="h-9 px-4 rounded-md border border-tg bg-[var(--panel-bg)] text-sm"
                        disabled={loading}
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={onConfirm}
                        className="h-9 px-4 rounded-md text-sm font-extrabold"
                        style={{ background: "var(--tg-primary)", color: "#fff" }}
                        disabled={loading}
                    >
                        {loading ? "Eliminando…" : "Eliminar"}
                    </button>
                </div>
            </div>
        </ModalOverlay>
    );
}

export default function TransactionsPage() {

    const {
        items, page, setPage, loading, refresh,
        total_pages, page_size, total, filters, setFilters, options,
        summaryByType, hasNextPage,
    } = useTransactions(1, 8) as any;

    const { remove, loading: deleting } = useDeleteTransaction();
    const { create, loading: creating } = useCreateTransaction();
    const { success, error } = useNotifications();

    // estado para confirmación
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [pendingTx, setPendingTx] = useState<TransactionView | null>(null);

    const [openCreate, setOpenCreate] = useState(false);
    // The date range filters the table on this screen; the header period
    // selector belongs to the dashboard and does not reach here.
    const [range, setRange] = useState<DateRange | undefined>(undefined);
    const [extractOpen, setExtractOpen] = useState(false);

    // Totals span the whole filtered set, so they come from the API. They used
    // to be summed from the rows the client had downloaded, which was only
    // correct because the client downloaded every page.
    const checkExtract = useMemo(() => {
        if (!filters.bank) return { ingresos: 0, retiros: 0, saldo: 0 };
        let i = 0, r = 0;
        for (const [typeName, amount] of Object.entries(summaryByType ?? {})) {
            const typ = typeName.toLowerCase();
            if (typ.includes("ingreso") || typ.includes("pago venta")) i += Number(amount);
            else if (typ.includes("retiro") || typ.includes("pago compra")) r += Number(amount);
        }
        return { ingresos: i, retiros: r, saldo: i - r };
    }, [summaryByType, filters.bank]);

    const [start, end] = useMemo(() => {
        const win = 5;
        if (!total_pages || total_pages <= win) return [1, total_pages || 1] as const;
        const s = Math.max(1, Math.min(page - 2, (total_pages || 1) - (win - 1)));
        return [s, s + (win - 1)] as const;
    }, [page, total_pages]);

    const fromRow = useMemo(() => (total === 0 ? 0 : (page - 1) * (page_size || 8) + 1), [page, page_size, total]);
    const toRow = useMemo(() => Math.min(page * (page_size || 8), total || 0), [page, page_size, total]);

    // dispara confirmación
    function requestDelete(tx: TransactionView) {
        setPendingTx(tx);
        setConfirmOpen(true);
    }

    async function confirmDelete() {
        if (!pendingTx) return;
        try {
            await remove(pendingTx.id);
            success("Transacción eliminada");
            setConfirmOpen(false);
            setPendingTx(null);
            setPage(1);
            refresh();
        } catch (e: any) {
            error(apiErrorMessage(e) ?? "Error eliminando transacción");
        }
    }

    function clearFilters() {
        setFilters({ q: "", bank: "", type: "", origin: "all", dateRange: undefined } as any);
        setRange(undefined);
        setRange(undefined);
        setPage(1);
    }

    const onPrev = () => { if (page > 1) setPage(page - 1); };
    const onNext = () => { if (hasNextPage) setPage(page + 1); };
    const goToPage = (p: number) => setPage(Math.min(Math.max(1, p), total_pages));

    const bancos = options.banks;
    const tipos = options.types;

    // Utilidad para quitar glow en selects
    const selectNoGlow =
        "focus:outline-none focus:ring-0 focus-visible:ring-0 focus:shadow-none shadow-none";

    const selectNoGlowStyle = { boxShadow: "none" } as const;

    return (
        <div className="h-full flex flex-col min-h-0">
            {/* filtros desktop */}
            <div className="hidden sm:flex mb-3 gap-3 flex-wrap">
                <label className="relative flex h-10 flex-1 min-w-[200px] max-w-[440px]">
                    <span className="absolute inset-y-0 left-3 flex items-center text-tg-muted pointer-events-none">
                        <MaterialIcon name="search" size={18} />
                    </span>
                    <input
                        type="search"
                        placeholder="Buscar..."
                        className="h-10 w-full rounded-md border border-tg bg-tg-card pl-9 pr-3 focus:outline-none"
                        value={filters.q ?? ""}
                        onChange={(e) => { setFilters((f: any) => ({ ...f, q: e.target.value })); setPage(1); }}
                    />
                </label>

                <div className="flex items-center gap-2 flex-wrap flex-1 justify-end">
                    {filters.bank && (
                        <button
                            onClick={() => setExtractOpen(true)}
                            className="hidden md:flex h-10 rounded-md border border-tg bg-tg-card px-4 text-sm font-bold items-center justify-center shadow-sm text-tg-primary"
                        >
                            Ver extracto
                        </button>
                    )}
                    <Dropdown aria-label="Banco"
                        value={filters.bank ?? ""}
                        onChange={(e) => { setFilters((f: any) => ({ ...f, bank: e.target.value })); setPage(1); }}
                        className={`h-10 min-w-[180px] rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted ${selectNoGlow}`}
                        style={selectNoGlowStyle}
                    >
                        <DropdownOption value="">Banco</DropdownOption>
                        {bancos.map((b: any, i: number) => (
                            <DropdownOption key={`${b}-${i}`} value={b}>
                                {b || "Sin nombre"}
                            </DropdownOption>
                        ))}
                    </Dropdown>

                    <Dropdown aria-label="Tipo"
                        value={filters.type ?? ""}
                        onChange={(e) => { setFilters((f: any) => ({ ...f, type: e.target.value })); setPage(1); }}
                        className={`h-10 min-w-[160px] rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted ${selectNoGlow}`}
                        style={selectNoGlowStyle}
                    >
                        <DropdownOption value="">Tipo</DropdownOption>
                        {tipos.map((t: any) => (<DropdownOption key={t} value={t}>{t}</DropdownOption>))}
                    </Dropdown>

                    <Dropdown aria-label="Origen"
                        value={filters.origin ?? "all"}
                        onChange={(e) => { setFilters((f: any) => ({ ...f, origin: e.target.value as "all" | "auto" | "manual" })); setPage(1); }}
                        className={`h-10 min-w-[140px] rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted ${selectNoGlow}`}
                        style={selectNoGlowStyle}
                    >
                        <DropdownOption value="all">Origen</DropdownOption>
                        <DropdownOption value="manual">Manual</DropdownOption>
                        <DropdownOption value="auto">Automática</DropdownOption>
                    </Dropdown>

                    <DateRangePicker className={datePickerSxDesktop + " whitespace-nowrap"} value={range} onChange={(r) => { setRange(r); setPage(1); setFilters((f: any) => ({ ...f, dateRange: r })); }} />

                    <button
                        type="button"
                        onClick={clearFilters}
                        className="h-10 rounded-md px-4 text-sm border border-tg bg-[var(--panel-bg)] whitespace-nowrap"
                    >
                        Limpiar filtros
                    </button>

                    <button
                        onClick={() => setOpenCreate(true)}
                        className="h-10 rounded-md px-5 text-sm font-extrabold shadow-sm inline-flex items-center gap-2 whitespace-nowrap"
                        style={{ background: "var(--tg-primary)", color: "#fff" }}
                        disabled={creating}
                    >
                        <MaterialIcon name="add_circle" size={18} />
                        Nueva transacción
                    </button>
                </div>
            </div>

            {/* filtros móviles */}
            <div className="flex sm:hidden mb-3 flex-wrap gap-2 justify-between">
                <div className="flex w-full gap-2">
                    <label className="relative flex-1">
                        <span className="absolute inset-y-0 left-2 flex items-center text-tg-muted pointer-events-none">
                            <MaterialIcon name="search" size={18} />
                        </span>
                        <input
                            type="search"
                            placeholder="Buscar…"
                            className="h-9 w-full rounded-md border border-tg bg-tg-card pl-8 pr-2 text-[14px] focus:outline-none"
                            value={filters.q ?? ""}
                            onChange={(e) => { setFilters((f: any) => ({ ...f, q: e.target.value })); setPage(1); }}
                        />
                    </label>
                    <button
                        onClick={clearFilters}
                        className="h-9 px-3 rounded-md border border-tg bg-[var(--panel-bg)] text-sm flex items-center gap-1"
                        title="Limpiar filtros"
                    >
                        <MaterialIcon name="filter_alt_off" size={16} />
                        <span className="hidden sm:inline">Limpiar</span>
                    </button>
                </div>

                <div className="flex w-full gap-2">
                    <Dropdown aria-label="Banco"
                        value={filters.bank ?? ""}
                        onChange={(e) => { setFilters((f: any) => ({ ...f, bank: e.target.value })); setPage(1); }}
                        className={`flex-1 h-9 rounded-md border border-tg bg-tg-card px-2 text-[13px] ${selectNoGlow}`}
                        style={selectNoGlowStyle}
                    >
                        <DropdownOption value="">Banco</DropdownOption>
                        {options.banks.map((b: any) => <DropdownOption key={b} value={b}>{b}</DropdownOption>)}
                    </Dropdown>

                    <Dropdown aria-label="Tipo"
                        value={filters.type ?? ""}
                        onChange={(e) => { setFilters((f: any) => ({ ...f, type: e.target.value })); setPage(1); }}
                        className={`flex-1 h-9 rounded-md border border-tg bg-tg-card px-2 text-[13px] ${selectNoGlow}`}
                        style={selectNoGlowStyle}
                    >
                        <DropdownOption value="">Tipo</DropdownOption>
                        {options.types.map((t: any) => <DropdownOption key={t} value={t}>{t}</DropdownOption>)}
                    </Dropdown>

                    <DateRangePicker
                        className={datePickerSxMobile}


                        value={range}
                        onChange={(r) => { setRange(r); setPage(1); setFilters((f: any) => ({ ...f, dateRange: r })); }}
                    />
                </div>

                {filters.bank && (
                    <button
                        onClick={() => setExtractOpen(true)}
                        className="w-full h-9 rounded-md border border-tg bg-tg-card text-[var(--tg-primary)] text-sm font-bold"
                    >
                        Ver extracto
                    </button>
                )}
                <button
                    onClick={() => setOpenCreate(true)}
                    className="w-full h-9 mt-1 rounded-md text-sm font-bold bg-tg-primary text-white flex items-center justify-center gap-1"
                >
                    <MaterialIcon name="add_circle" size={16} />
                    Nueva transacción
                </button>
            </div>

            {/* lista */}
            <div className="rounded-xl border flex-1 min-h-0 flex flex-col overflow-hidden mb-1" style={{ background: FRAME_BG, borderColor: BORDER }}>
                <div className="px-3 pt-3"><HeaderRow /></div>

                <div className="flex-1 min-h-0 overflow-auto px-3 pb-1 space-y-4 sm:space-y-3.5">
                    {loading && items.length === 0
                        ? Array.from({ length: SKELETON_COUNT }).map((_, i) => (<div key={`sk-${i}`} className="h-[60px] rounded-xl border bg-black/10 animate-pulse" />))
                        : (items.length === 0
                            ? <div className="h-full grid place-items-center text-tg-muted text-sm">Sin registros</div>
                            : items.map((r: any) => <TxRow key={r.id} r={r} onDelete={requestDelete} />))}
                </div>

                {/* paginación */}
                <div className="list-pagination shrink-0 px-3 pt-1 pb-2 flex flex-wrap gap-3 items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-sm">Líneas por página</span>
                        <Dropdown aria-label="Líneas por página"
                            value={page_size || 8}
                            disabled
                            className={`h-9 rounded-md border border-tg bg-[var(--panel-bg)] px-2 text-sm text-tg-muted ${selectNoGlow}`}
                            style={selectNoGlowStyle}
                        >
                            <DropdownOption value={page_size || 8}>{page_size || 8}</DropdownOption>
                        </Dropdown>
                    </div>

                    <MobilePagination page={page} totalPages={total_pages} onPageChange={goToPage} />
                    <div className="w-full text-center text-sm text-tg-muted sm:hidden">{fromRow} - {toRow} de {total ?? 0}</div>
                    <nav className="hidden sm:flex items-center gap-1">
                        <button disabled={page <= 1} onClick={() => setPage(1)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40">
                            <MaterialIcon name="first_page" size={16} />
                        </button>

                        <button disabled={page <= 1} onClick={() => setPage(page - 1)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40">
                            <MaterialIcon name="chevron_left" size={16} />
                        </button>

                        {Array.from({ length: (end - start + 1) || 1 }, (_, i) => (start ?? 1) + i).map((p) => {
                            const active = p === page;
                            return (
                                <button key={p} onClick={() => goToPage(p)}
                                    className={`h-9 min-w-9 px-3 rounded border ${active ? "bg-tg-primary text-white border-transparent" : "bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] text-white/90 border-white/10"} font-semibold`}
                                    aria-current={active ? "page" : undefined}>
                                    {p}
                                </button>
                            );
                        })}

                        <button disabled={!hasNextPage} onClick={onNext}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40">
                            <MaterialIcon name="chevron_right" size={16} />
                        </button>

                        <button disabled={page >= total_pages} onClick={() => goToPage(total_pages)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40">
                            <MaterialIcon name="last_page" size={16} />
                        </button>

                        <div className="h-9 min-w-[120px] grid place-items-center text-sm font-medium">
                            {fromRow} - {toRow} de {total ?? 0}
                        </div>
                    </nav>
                </div>
            </div>

            {/* Extracto Modal */}
            <ExtractoBancarioModal
                open={extractOpen}
                onClose={() => setExtractOpen(false)}
                banco={filters.bank || ""}
                ingresos={checkExtract.ingresos}
                retiros={checkExtract.retiros}
                saldo={checkExtract.saldo}
            />

            <NewTransactionModal
                open={openCreate}
                onClose={() => setOpenCreate(false)}
                loading={creating}
                onSubmit={async (payload: TransactionCreate) => {
                    try {
                        await create(payload);
                        success("Transacción creada");
                        setOpenCreate(false);
                        setPage(1);
                        refresh();
                    } catch (e: any) {
                        error(apiErrorMessage(e) ?? "Error al crear transacción");
                    }
                }}
            />

            {/* Modal de confirmación */}
            <ConfirmDeleteModal
                open={confirmOpen}
                tx={pendingTx}
                loading={deleting}
                onCancel={() => { setConfirmOpen(false); setPendingTx(null); }}
                onConfirm={confirmDelete}
            />
        </div>
    );
}
