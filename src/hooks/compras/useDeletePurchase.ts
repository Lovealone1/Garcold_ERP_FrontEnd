"use client";

import { apiErrorMessage } from "@/lib/apiError";
import { useState } from "react";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { deletePurchase } from "@/services/sales/purchase.api";
import { invalidateMovement } from "@/lib/query/invalidateMovement";
import type { Purchase } from "@/types/purchase";

type PurchasePage = {
    items: Purchase[];
    page: number;
    page_size: number;
    total?: number;
    total_pages?: number;
    has_next?: boolean;
};

type Tx = { id: number; purchase_id?: number | null };
type TxPage = {
    items: Tx[];
    page: number;
    page_size: number;
    total?: number;
    total_pages?: number;
    has_next?: boolean;
};

function stripPurchaseFromInfinite(
    data: InfiniteData<PurchasePage> | undefined,
    purchaseId: number
) {
    // setQueriesData matches every query under the prefix, including any that
    // is not an infinite list. Bail out instead of throwing past the mutation.
    if (!data || !Array.isArray(data.pages)) return data;
    let removed = false;

    const pages = data.pages.map((p) => {
        const filtered = p.items?.filter((x) => x.id !== purchaseId) ?? [];
        if (filtered.length !== (p.items?.length ?? 0)) removed = true;
        return { ...p, items: filtered };
    });

    if (!removed) return data;

    const first = pages[0];
    const total = Math.max(0, (first.total ?? 0) - 1);
    const pageSize = first.page_size || 1;
    const total_pages = Math.max(1, Math.ceil(total / pageSize));

    return {
        ...data,
        pages: pages.slice(0, total_pages),
        pageParams: data.pageParams,
    } as InfiniteData<PurchasePage>;
}

function stripTransactionsByPurchaseId(
    data: InfiniteData<TxPage> | undefined,
    purchaseId: number
) {
    // setQueriesData matches every query under the prefix, including any that
    // is not an infinite list. Bail out instead of throwing past the mutation.
    if (!data || !Array.isArray(data.pages)) return data;
    let removed = false;

    const pages = data.pages.map((p) => {
        const filtered = (p.items ?? []).filter(
            (t) => Number(t.purchase_id) !== Number(purchaseId)
        );
        if (filtered.length !== (p.items?.length ?? 0)) removed = true;
        return { ...p, items: filtered };
    });

    if (!removed) return data;

    const first = pages[0];
    const total = Math.max(0, (first.total ?? 0) - 1);
    const pageSize = first.page_size || 1;
    const total_pages = Math.max(1, Math.ceil(total / pageSize));

    return {
        ...data,
        pages: pages.slice(0, total_pages),
        pageParams: data.pageParams,
    } as InfiniteData<TxPage>;
}

export function useDeletePurchase() {
    const qc = useQueryClient();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleDelete(id: number) {
        setLoading(true);
        setError(null);

        try {
            await deletePurchase(id);

            qc.setQueriesData<InfiniteData<PurchasePage>>(
                { queryKey: ["purchases"] },
                (curr) => stripPurchaseFromInfinite(curr, id)
            );

            qc.setQueriesData<InfiniteData<TxPage>>(
                { queryKey: ["transactions"] },
                (curr) => stripTransactionsByPurchaseId(curr, id)
            );

            await invalidateMovement(qc, { kind: "purchase" });
        } catch (e: any) {
            const msg =
                apiErrorMessage(e) ?? e?.message ?? "Error eliminando compra";
            setError(msg);
            throw e;
        } finally {
            setLoading(false);
        }
    }

    return { deleteCompra: handleDelete, loading, error };
}
