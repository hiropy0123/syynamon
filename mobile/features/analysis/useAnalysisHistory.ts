import { useCallback, useEffect, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { getAnalysisList, type AnalysisSummary, deleteAnalysis, toggleFavorite } from "@/db/queries";

/** 解析履歴一覧を管理するフック */
export function useAnalysisHistory(favoritesOnly = false) {
  const db = useSQLiteContext();
  const [items, setItems] = useState<AnalysisSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const list = await getAnalysisList(db, { favoritesOnly });
    setItems(list);
    setLoading(false);
  }, [db, favoritesOnly]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const remove = useCallback(
    async (id: string) => {
      await deleteAnalysis(db, id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    },
    [db]
  );

  const toggle = useCallback(
    async (id: string) => {
      const newValue = await toggleFavorite(db, id);
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, is_favorite: newValue } : item
        )
      );
    },
    [db]
  );

  return { items, loading, refresh, remove, toggleFavorite: toggle };
}
