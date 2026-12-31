// app/(compras)/compras/page.tsx
"use client";
import { apiErrorMessage } from "@/lib/apiError";
import MobilePagination from "@/components/ui/MobilePagination";
import Dropdown, { DropdownOption } from "@/components/ui/Dropdown";


import { useMemo, useState, useEffect, CSSProperties } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { MaterialIcon } from "@/components/ui/material-icon";

import { usePurchases } from "@/hooks/compras/usePurchases";
import { useDeletePurchase } from "@/hooks/compras/useDeletePurchase";
import { useNotifications } from "@/components/providers/NotificationsProvider";

import { getPurchaseById } from "@/services/sales/purchase.api";

import CompraView from "@/features/compras/ViewDetalleCompras";
import PagoCompraModal from "@/features/compras/PagoCompraModal";
import PurchaseReceiptModal from "@/features/compras/PurchaseReceiptModal";

import type { Purchase } from "@/types/purchase";
import type { DateRange } from "react-day-picker";
import DateRangePicker from "@/components/ui/DateRangePicker/DateRangePicker";
import { toApiDate } from "@/lib/period/period";
import ModalOverlay from "@/components/ui/ModalOverlay";
/* -------- Tokens visuales (alineado con Ventas) -------- */
const FRAME_BG = "color-mix(in srgb, var(--tg-bg) 90%, #fff 3%)";
const OUTER_BG = "color-mix(in srgb, var(--tg-bg) 55%, #000 45%)";
const INNER_BG = "color-mix(in srgb, var(--tg-bg) 95%, #fff 2%)";
const PILL_BG = "color-mix(in srgb, var(--tg-card-bg) 60%, #000 40%)";
const ACTION_BG = "color-mix(in srgb, var(--tg-primary) 28%, transparent)";
const BORDER = "var(--tg-border)";
const pill =
    "min-w-[90px] h-8 px-2.5 rounded-md grid place-items-center text-[13px] text-white/90 border";
const actionBtn =
    "tap-target h-8 w-8 grid place-items-center rounded-full text-[var(--tg-primary)] hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-tg-primary";
const MUTED_BG = "color-mix(in srgb, var(--tg-muted) 28%, transparent)";
/* MÓVIL: DateRangePicker compacto */
const DPR_MOBILE =
    "[&_input]:h-10 [&_input]:w-full [&_input]:rounded-l-md [&_input]:border [&_input]:border-tg " +
    "[&_input]:bg-tg-card [&_input]:px-3 [&_input]:text-[14px] [&_input]:text-tg-card " +
    "[&_button]:h-10 [&_button]:w-10 [&_button]:rounded-r-md [&_button]:p-0 " +
    "[&_button]:border [&_button]:border-l-0 [&_button]:border-tg [&_button]:bg-tg-card " +
    "[&_button_svg]:!m-0 inline-flex w-full";

const money = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
});
const clip = (s?: string | null, n = 24) =>
    (s ?? "—").length > n
        ? (s as string).slice(0, n).trimEnd() + "…"
        : (s ?? "—");
const SKELETON_COUNT = 8;

/* Indicador */
function Dot({ color }: { color: string }) {
    return (
        <span
            className="inline-block h-3 w-3 rounded-full"
            style={{ backgroundColor: color }}
        />
    );
}

/* Header desktop */
const GRID_COLS = "30px 220px 1fr 150px 170px 170px 208px";
const HEADER_COLS = "160px 220px 1fr 160px 170px 240px 40px";

function HeaderRow() {
    return (
        <div
            className="hidden sm:grid items-center gap-3 mb-2 font-extrabold mx-2"
            style={{ gridTemplateColumns: HEADER_COLS }}
        >
            <span />
            <span className="text-white">Proveedor</span>
            <span className="text-white text-right">Total</span>
            <span className="text-white text-right">Saldo</span>
            <span className="text-white text-right">Fecha</span>
            <span className="text-white text-right">Acciones</span>
        </div>
    );
}

/* Card/Fila */
function PurchaseRow({
    v,
    onView,
    onPay,
    onReceipts,
    onDelete,
}: {
    v: Purchase;
    onView: (row: Purchase) => void;
    onPay: (row: Purchase) => void;
    onReceipts: (row: Purchase) => void;
    onDelete: (row: Purchase) => void;
}) {
    const hasBalance = (v.balance ?? 0) > 0;
    const dotColor = (v.balance ?? 0) > 0 ? "#d97706" : "var(--tg-primary)";
    return (
        <div
            className="relative rounded-xl border shadow-sm"
            style={{ background: OUTER_BG, borderColor: BORDER }}
        >
            {/* Desktop */}
            <div
                className="hidden sm:block mx-1.5 my-2 rounded-md px-3 py-2.5"
                style={{ background: INNER_BG }}
            >
                <div
                    className="grid items-center gap-3"
                    style={{ gridTemplateColumns: GRID_COLS }}
                >
                    <div className="grid place-items-center">
                        <Dot color={dotColor} />
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                        <div
                            className={`${pill} font-extrabold tracking-wide`}
                            style={{ background: PILL_BG, borderColor: BORDER }}
                        >
                            {v.id}
                        </div>
                        <div className="text-[13px] text-white/90 truncate">
                            {clip(v.supplier, 42)}
                        </div>
                    </div>

                    <div
                        className={`${pill} max-w-[260px] min-w-[200px] whitespace-nowrap overflow-hidden text-ellipsis`}
                        style={{ background: PILL_BG, borderColor: BORDER }}
                        title={v.bank || "—"}
                    >
                        {clip(v.bank, 24)}
                    </div>

                    <div
                        className={`${pill} font-semibold text-right`}
                        style={{ background: PILL_BG, borderColor: BORDER }}
                    >
                        {money.format(v.total)}
                    </div>

                    <div
                        className={`${pill} font-semibold text-right`}
                        style={{ background: PILL_BG, borderColor: BORDER }}
                    >
                        {money.format(v.balance ?? 0)}
                    </div>

                    <div
                        className={`${pill} text-center`}
                        style={{ background: PILL_BG, borderColor: BORDER }}
                    >
                        {format(new Date(v.purchase_date), "dd MMM yyyy", {
                            locale: es,
                        })}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                        <button
                            className={actionBtn}
                            style={{ background: ACTION_BG }}
                            aria-label="ver"
                            onClick={() => onView(v)}
                        >
                            <MaterialIcon name="visibility" size={18} />
                        </button>
                        <button
                            className={actionBtn}
                            style={{ background: ACTION_BG }}
                            aria-label="comprobantes"
                            onClick={() => onReceipts(v)}
                        >
                            <MaterialIcon name="upload_file" size={18} />
                        </button>
                        <button
                            className={`${actionBtn} ${hasBalance ? "text-[var(--tg-primary)]" : "text-tg-muted opacity-50 cursor-not-allowed"}`}
                            style={{ background: hasBalance ? ACTION_BG : MUTED_BG }}
                            aria-label="abonar"
                            onClick={hasBalance ? () => onPay(v) : undefined}
                            disabled={!hasBalance}
                        >
                            <MaterialIcon name="payments" size={18} />
                        </button>
                        <button
                            className="tap-target h-8 w-8 grid place-items-center rounded-full"
                            style={{ background: "#7a1010" }}
                            aria-label="eliminar"
                            onClick={() => onDelete(v)}
                        >
                            <MaterialIcon
                                name="delete"
                                size={16}
                                className="text-[#ff4d4f]"
                            />
                        </button>
                    </div>
                </div>
            </div>

            {/* Móvil */}
            <div
                className="sm:hidden mx-2.5 my-3 rounded-md px-3 py-2 min-h-[84px]"
                style={{ background: INNER_BG }}
            >
                <div className="flex items-start gap-2">
                    <Dot color={dotColor} />
                    <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2 min-w-0">
                            <span
                                className={`${pill} !h-6 !min-w-[64px] !text-[12px]`}
                                style={{ background: PILL_BG, borderColor: BORDER }}
                            >
                                {v.id}
                            </span>
                            <span className="text-sm font-extrabold tracking-wide truncate">
                                {v.supplier}
                            </span>
                        </div>
                        <div className="mt-1 grid grid-cols-3 gap-2">
                            <div
                                className="rounded-md border px-2 py-1 text-center text-[12px]"
                                style={{ background: PILL_BG, borderColor: BORDER }}
                            >
                                <div className="uppercase opacity-70">Método</div>
                                <div className="font-medium whitespace-nowrap overflow-hidden text-ellipsis">
                                    {clip(v.bank, 16)}
                                </div>
                            </div>
                            <div
                                className="rounded-md border px-2 py-1 text-center text-[12px]"
                                style={{ background: PILL_BG, borderColor: BORDER }}
                            >
                                <div className="uppercase opacity-70">Total</div>
                                <div className="font-semibold">
                                    {money.format(v.total)}
                                </div>
                            </div>
                            <div
                                className="rounded-md border px-2 py-1 text-center text-[12px]"
                                style={{ background: PILL_BG, borderColor: BORDER }}
                            >
                                <div className="uppercase opacity-70">Saldo</div>
                                <div className="font-semibold">
                                    {money.format(v.balance ?? 0)}
                                </div>
                            </div>
                        </div>
                        <div className="mt-1 text-[12px] opacity-80">
                            {format(new Date(v.purchase_date), "dd MMM yyyy", {
                                locale: es,
                            })}
                        </div>
                    </div>

                    <div className="ml-2 flex items-center gap-2 shrink-0">
                        <button
                            className={actionBtn}
                            style={{ background: ACTION_BG }}
                            aria-label="ver"
                            onClick={() => onView(v)}
                        >
                            <MaterialIcon name="visibility" size={18} />
                        </button>
                        <button
                            className={actionBtn}
                            style={{ background: ACTION_BG }}
                            aria-label="comprobantes"
                            onClick={() => onReceipts(v)}
                        >
                            <MaterialIcon name="upload_file" size={18} />
                        </button>
                        <button
                            className={actionBtn}
                            style={{ background: ACTION_BG }}
                            aria-label="abonar"
                            onClick={() => onPay(v)}
                        >
                            <MaterialIcon name="payments" size={18} />
                        </button>
                        <button
                            className="tap-target h-8 w-8 grid place-items-center rounded-full"
                            style={{ background: "#7a1010" }}
                            aria-label="eliminar"
                            onClick={() => onDelete(v)}
                        >
                            <MaterialIcon
                                name="delete"
                                size={16}
                                className="text-[#ff4d4f]"
                            />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ----------------- Página ----------------- */

export default function ComprasPage() {
    const router = useRouter();
    const { success, error } = useNotifications();

    const {
        items,
        page,
        setPage,
        pageSize,
        total,
        totalPages,
        loading,
        reload,
        filters,
        setFilters,
        options: purchaseOptions,
        optionsError,
        retryOptions,
    } = usePurchases({}, 8);

    // The date range filters the table on this screen; the header period
    // selector belongs to the dashboard and does not reach here.
    const [range, setRange] = useState<DateRange | undefined>();
    // Bank names arrive with the other filter options, in the same request.
    const bancos: string[] = purchaseOptions.banks;
    // Status names must come from the same purchase dataset as the list. The
    // global status catalog can contain sale states that the API rejects here.
    const estadoOptions: string[] = purchaseOptions.statuses;

    // Handlers filtros -> se envían al hook (server-side)
    const handleSearch = (value: string) =>
        setFilters((f) => ({ ...f, q: value || undefined }));

    const handleEstado = (value: string) =>
        setFilters((f) => ({ ...f, status: value || undefined }));

    const handleBanco = (value: string) =>
        setFilters((f) => ({ ...f, bank: value || undefined }));

    const handleRange = (r?: DateRange) => {
        setRange(r);
        // Bare dates: the API reads one as the whole day in Bogota.
        const from = toApiDate(r?.from) ?? undefined;
        const to = toApiDate(r?.to ?? r?.from) ?? undefined;
        setFilters((f) => ({ ...f, from, to }));
    };

    const handleClearFilters = () => {
        setRange(undefined);
        setFilters({});
    };

    // The server owns pagination now; there is no local buffer to top up.
    const handlePageChange = (target: number) => {
        if (target <= 0 || target > totalPages || target === page) return;
        setPage(target);
    };

    const fromRow = useMemo(
        () => (total === 0 ? 0 : (page - 1) * pageSize + 1),
        [page, pageSize, total]
    );
    const toRow = useMemo(
        () => Math.min(page * pageSize, total || 0),
        [page, pageSize, total]
    );

    const [start, end] = useMemo(() => {
        const win = 5;
        if (totalPages <= win) return [1, totalPages] as const;
        const s = Math.max(
            1,
            Math.min(page - 2, totalPages - (win - 1))
        );
        return [s, s + (win - 1)] as const;
    }, [page, totalPages]);

    /* Modales y acciones */
    const [openView, setOpenView] = useState(false);
    const [compraSel, setCompraSel] = useState<Purchase | null>(null);

    const [openPay, setOpenPay] = useState(false);
    const [compraPay, setCompraPay] = useState<Purchase | null>(null);

    const [openReceipts, setOpenReceipts] = useState(false);
    const [purchaseForUpload, setPurchaseForUpload] =
        useState<Purchase | null>(null);

    const { deleteCompra, loading: deleting } = useDeletePurchase();
    const [openDelete, setOpenDelete] = useState(false);
    const [compraDel, setCompraDel] = useState<Purchase | null>(null);

    function onView(row: Purchase) {
        setCompraSel(row);
        setOpenView(true);
    }
    function onPay(row: Purchase) {
        setCompraPay(row);
        setOpenPay(true);
    }
    function onReceipts(row: Purchase) {
        setPurchaseForUpload(row);
        setOpenReceipts(true);
    }

    async function handlePaid(compraId: number) {
        const currentPage = page;
        const fresh = await getPurchaseById(compraId);
        setCompraPay(fresh);
        if (openView && compraSel?.id === compraId) {
            setCompraSel(fresh);
        }
        await reload();
        setPage(Math.min(currentPage, totalPages || 1));
        success("Compra actualizada");
    }

    function openDeleteModal(row: Purchase) {
        setCompraDel(row);
        setOpenDelete(true);
    }

    return (
        <div
            className="h-full flex flex-col min-h-0"
        >
            {/* Toolbar DESKTOP */}
            <div className="hidden sm:flex mb-3 items-center justify-between gap-3">
                <label className="relative flex h-10 w-full max-w-[440px]">
                    <span className="absolute inset-y-0 left-3 flex items-center text-tg-muted pointer-events-none">
                        <MaterialIcon name="search" size={18} />
                    </span>
                    <input
                        type="search"
                        placeholder="Buscar compra por proveedor, método o #..."
                        className="h-10 w-full rounded-md border border-tg bg-tg-card text-tg-card pl-9 pr-3 focus:outline-none"
                        value={filters.q ?? ""}
                        onChange={(e) => handleSearch(e.target.value)}
                    />
                </label>

                <div className="flex items-center gap-2">
                    <Dropdown
                        value={filters.status ?? ""}
                        onChange={(e) => handleEstado(e.target.value)}
                        className="h-10 min-w-[160px] rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted"
                        aria-label="Filtro por estado"
                    >
                        <DropdownOption value="">Estado</DropdownOption>
                        {estadoOptions.map((nombre) => (
                            <DropdownOption key={nombre} value={nombre}>
                                {nombre}
                            </DropdownOption>
                        ))}
                    </Dropdown>

                    <Dropdown
                        value={filters.bank ?? ""}
                        onChange={(e) => handleBanco(e.target.value)}
                        className="h-10 min-w-[180px] rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted"
                        aria-label="Filtro por banco"
                    >
                        <DropdownOption value="">
                            {filters.bank ? "Banco" : "Método pago"}
                        </DropdownOption>
                        {bancos.map((nombre) => (
                            <DropdownOption key={nombre} value={nombre}>
                                {nombre}
                            </DropdownOption>
                        ))}
                    </Dropdown>

                    <DateRangePicker value={range} onChange={handleRange} />

                    <button
                        type="button"
                        onClick={handleClearFilters}
                        className="h-10 rounded-md px-3 text-sm border border-tg bg-[var(--panel-bg)]"
                    >
                        Limpiar filtros
                    </button>

                    <button
                        onClick={() => router.push("/comercial/compras/crear")}
                        className="h-10 rounded-md px-4 text-sm font-extrabold shadow-sm inline-flex items-center gap-2"
                        style={{
                            background: "var(--tg-primary)",
                            color: "#fff",
                        }}
                    >
                        <MaterialIcon name="add_circle" size={18} />
                        Nueva compra
                    </button>
                </div>
            </div>

            {/* Toolbar MÓVIL */}
            <div className="sm:hidden mb-3 space-y-2">
                <label className="relative flex h-10 w-full">
                    <span className="absolute inset-y-0 left-3 flex items-center text-tg-muted pointer-events-none">
                        <MaterialIcon name="search" size={18} />
                    </span>
                    <input
                        type="search"
                        placeholder="Buscar compra por proveedor..."
                        className="h-10 w-full rounded-md border border-tg bg-tg-card text-tg-card pl-9 pr-3 focus:outline-none"
                        value={filters.q ?? ""}
                        onChange={(e) => handleSearch(e.target.value)}
                    />
                </label>

                <div className="grid grid-cols-2 gap-2">
                    <Dropdown aria-label="Estado"
                        value={filters.status ?? ""}
                        onChange={(e) => handleEstado(e.target.value)}
                        className="h-10 w-full rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted"
                    >
                        <DropdownOption value="">Estado</DropdownOption>
                        {estadoOptions.map((nombre) => (
                            <DropdownOption key={nombre} value={nombre}>
                                {nombre}
                            </DropdownOption>
                        ))}
                    </Dropdown>

                    <Dropdown aria-label="Banco"
                        value={filters.bank ?? ""}
                        onChange={(e) => handleBanco(e.target.value)}
                        className="h-10 w-full rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted"
                    >
                        <DropdownOption value="">
                            {filters.bank ? "Banco" : "Método pago"}
                        </DropdownOption>
                        {bancos.map((nombre) => (
                            <DropdownOption key={nombre} value={nombre}>
                                {nombre}
                            </DropdownOption>
                        ))}
                    </Dropdown>
                </div>

                <div className="grid grid-cols-[1fr_auto] gap-2">
                    <DateRangePicker
                        className={DPR_MOBILE}
                        value={range}
                        onChange={handleRange}
                    />
                    <button
                        type="button"
                        onClick={handleClearFilters}
                        className="h-10 rounded-md px-4 text-[14px] font-semibold border border-tg bg-[var(--panel-bg)]"
                    >
                        Limpiar
                    </button>
                </div>

                <button
                    onClick={() => router.push("/comercial/compras/crear")}
                    className="h-10 w-full rounded-md px-4 text-sm font-extrabold shadow-sm inline-flex items-center justify-center gap-2"
                    style={{
                        background: "var(--tg-primary)",
                        color: "#fff",
                    }}
                >
                    <MaterialIcon name="add_circle" size={18} />
                    Nueva compra
                </button>
            </div>

            {optionsError && (
                <div role="alert" className="mb-3 flex items-center justify-between gap-3 rounded-md border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                    <span>No se pudieron cargar los filtros de compras.</span>
                    <button type="button" onClick={() => void retryOptions()} className="font-semibold underline">
                        Reintentar
                    </button>
                </div>
            )}

            {/* Marco + lista */}
            <div
                className="rounded-xl border flex-1 min-h-0 flex flex-col overflow-hidden mb-1"
                style={{ background: FRAME_BG, borderColor: BORDER }}
            >
                <div className="px-3 pt-3">
                    <HeaderRow />
                </div>

                <div className="flex-1 min-h-0 overflow-auto px-3 pb-1 space-y-4 sm:space-y-3.5">
                    {loading
                        ? Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                            <div
                                key={`sk-${i}`}
                                className="h-[60px] rounded-xl border bg-black/10 animate-pulse"
                            />
                        ))
                        : items.length === 0
                            ? (
                                <div className="h-full grid place-items-center text-tg-muted text-sm">
                                    Sin registros
                                </div>
                            )
                            : items.map((r) => (
                                <PurchaseRow
                                    key={r.id}
                                    v={r}
                                    onView={onView}
                                    onPay={onPay}
                                    onReceipts={onReceipts}
                                    onDelete={openDeleteModal}
                                />
                            ))}
                </div>

                {/* Paginación */}
                <div className="list-pagination shrink-0 px-3 pt-1 pb-2 flex flex-wrap gap-3 items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-sm">Líneas por página</span>
                        <Dropdown aria-label="Líneas por página"
                            value={pageSize}
                            disabled
                            className="h-9 rounded-md border border-tg bg-[var(--panel-bg)] px-2 text-sm text-tg-muted"
                        >
                            <DropdownOption value={pageSize}>{pageSize}</DropdownOption>
                        </Dropdown>
                    </div>

                    <MobilePagination page={page} totalPages={totalPages} onPageChange={handlePageChange} />
                    <div className="w-full text-center text-sm text-tg-muted sm:hidden">{fromRow} - {toRow} de {total ?? 0}</div>
                    <nav className="hidden sm:flex items-center gap-1">
                        <button
                            disabled={page <= 1}
                            onClick={() => handlePageChange(1)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40"
                        >
                            <MaterialIcon name="first_page" size={16} />
                        </button>
                        <button
                            disabled={page <= 1}
                            onClick={() => handlePageChange(page - 1)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40"
                        >
                            <MaterialIcon name="chevron_left" size={16} />
                        </button>

                        {Array.from(
                            { length: end - start + 1 },
                            (_, i) => start + i
                        ).map((p) => {
                            const active = p === page;
                            return (
                                <button
                                    key={p}
                                    onClick={() => handlePageChange(p)}
                                    className={`h-9 min-w-9 px-3 rounded border ${active
                                        ? "bg-tg-primary text-white border-transparent"
                                        : "bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] text-white/90 border-white/10"
                                        } font-semibold`}
                                    aria-current={active ? "page" : undefined}
                                >
                                    {p}
                                </button>
                            );
                        })}

                        <button
                            disabled={page >= totalPages}
                            onClick={() => handlePageChange(page + 1)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40"
                        >
                            <MaterialIcon name="chevron_right" size={16} />
                        </button>
                        <button
                            disabled={page >= totalPages}
                            onClick={() => handlePageChange(totalPages)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40"
                        >
                            <MaterialIcon name="last_page" size={16} />
                        </button>

                        <div className="h-9 min-w-[120px] grid place-items-center text-sm font-medium">
                            {fromRow} - {toRow} de {total ?? 0}
                        </div>
                    </nav>
                </div>
            </div>

            {/* Ver */}
            {openView && (
                <CompraView
                    open={openView}
                    onClose={() => setOpenView(false)}
                    compra={compraSel}
                />
            )}

            {/* Pagar */}
            {openPay && (
                <PagoCompraModal
                    open={openPay}
                    onClose={() => setOpenPay(false)}
                    compra={compraPay}
                    onPaid={async () => {
                        if (compraPay?.id) await handlePaid(compraPay.id);
                    }}
                />
            )}

            {/* Comprobantes */}
            {openReceipts && purchaseForUpload && (
                <PurchaseReceiptModal
                    open={openReceipts}
                    onClose={() => setOpenReceipts(false)}
                    purchaseId={purchaseForUpload.id}
                    max={6}
                    ratio="3/4"
                />
            )}

            {/* Eliminar */}
            {openDelete && (
                <ModalOverlay open onClose={() => setOpenDelete(false)} locked={deleting}>
                    <div
                        className="w-full max-w-[420px] rounded-lg border bg-[var(--panel-bg)] shadow-xl"
                        style={{ borderColor: BORDER }}
                    >
                        <div
                            className="px-4 py-3 border-b flex items-center gap-2"
                            style={{ borderColor: BORDER }}
                        >
                            <MaterialIcon name="warning" size={18} />
                            <h3 className="text-base font-semibold">
                                Confirmar eliminación
                            </h3>
                        </div>
                        <div className="px-4 py-4 text-sm">
                            ¿Seguro que deseas eliminar la compra #{compraDel?.id}? Esta
                            acción no se puede deshacer.
                        </div>
                        <div
                            className="px-4 py-3 border-t flex justify-end gap-2"
                            style={{ borderColor: BORDER }}
                        >
                            <button
                                onClick={() => setOpenDelete(false)}
                                className="h-9 rounded-md px-3 text-sm hover:bg-black/10"
                                disabled={deleting}
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={async () => {
                                    if (!compraDel) return;
                                    try {
                                        await deleteCompra(compraDel.id);
                                        setOpenDelete(false);
                                        success("Compra eliminada");
                                        await reload();
                                    } catch (e: any) {
                                        error(
                                            apiErrorMessage(e) ??
                                            "Error eliminando compra"
                                        );
                                    }
                                }}
                                className="h-9 rounded-md px-3 text-sm font-medium text-white disabled:opacity-60"
                                style={{ background: "#7a1010" }}
                                disabled={deleting}
                            >
                                {deleting ? "Eliminando..." : "Eliminar"}
                            </button>
                        </div>
                    </div>
                </ModalOverlay>
            )}
        </div>
    );
}
