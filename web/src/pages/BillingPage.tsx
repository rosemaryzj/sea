import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n/provider";
import { fetchBillingAccounts, fetchBillingBillDetails, fetchBillingBills } from "../lib/billingApi";
import type { BillingAccountItem, BillingBillDetailItem, BillingBillItem } from "../types/billing";

function currentBillPeriod() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

function ownerKey(value: string | undefined) {
  return value && value.trim() ? value : "";
}

export default function BillingPage() {
  const { t } = useI18n();
  const [billPeriod, setBillPeriod] = useState(currentBillPeriod());
  const [accounts, setAccounts] = useState<BillingAccountItem[]>([]);
  const [selectedOwnerID, setSelectedOwnerID] = useState("");
  const [bills, setBills] = useState<BillingBillItem[]>([]);
  const [selectedBillID, setSelectedBillID] = useState("");
  const [details, setDetails] = useState<BillingBillDetailItem[]>([]);
  const [scopeNote, setScopeNote] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedBill = useMemo(() => bills.find((item) => item.bill_id === selectedBillID), [bills, selectedBillID]);

  useEffect(() => {
    let cancelled = false;
    async function loadBase() {
      try {
        setIsLoading(true);
        setErrorMessage("");
        const [accountResult, billResult] = await Promise.all([
          fetchBillingAccounts({ limit: 100, offset: 0 }),
          fetchBillingBills({
            bill_period: billPeriod,
            owner_id: ownerKey(selectedOwnerID),
            limit: 50,
            offset: 0
          })
        ]);
        if (cancelled) {
          return;
        }
        setAccounts(accountResult.items || []);
        setBills(billResult.items || []);
        setScopeNote(billResult.data_scope_note || "");
        setSelectedBillID("");
        setDetails([]);
        setIsDetailModalOpen(false);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : t("billing.error.load", "账单加载失败，请稍后重试。"));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }
    void loadBase();
    return () => {
      cancelled = true;
    };
  }, [billPeriod, selectedOwnerID, t]);

  useEffect(() => {
    if (!selectedBillID || !selectedBill) {
      return;
    }
    const selectedProduct = selectedBill.product || "";
    const selectedBillOwnerID = selectedBill.owner_id || "";
    const selectedBusinessMode = selectedBill.business_mode || "";
    let cancelled = false;
    async function loadDetails() {
      try {
        setIsDetailLoading(true);
        const result = await fetchBillingBillDetails(selectedBillID, {
          bill_period: billPeriod,
          owner_id: ownerKey(selectedBillOwnerID),
          product: selectedProduct,
          business_mode: selectedBusinessMode,
          limit: 200,
          offset: 0
        });
        if (cancelled) {
          return;
        }
        setDetails(result.items || []);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : t("billing.error.detail", "账单明细加载失败，请稍后重试。"));
        }
      } finally {
        if (!cancelled) {
          setIsDetailLoading(false);
        }
      }
    }
    void loadDetails();
    return () => {
      cancelled = true;
    };
  }, [billPeriod, selectedBill, selectedBillID, selectedOwnerID, t]);

  useEffect(() => {
    if (!isDetailModalOpen) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsDetailModalOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDetailModalOpen]);

  function openBillDetail(billID: string) {
    setSelectedBillID(billID);
    setIsDetailModalOpen(true);
  }

  return (
    <main className="billing-page">
      <header className="billing-page__header">
        <div className="billing-page__title-group">
          <h1>{t("billing.title", "账单")}</h1>
          <p>{scopeNote || t("billing.scope", "展示当前平台 AK/SK 可见范围内的账单数据。")}</p>
        </div>
        <label className="billing-page__period">
          <span>{t("billing.period", "账期")}</span>
          <input type="month" value={billPeriod} onChange={(event) => setBillPeriod(event.target.value)} />
        </label>
      </header>

      {errorMessage ? <section className="billing-page__error">{errorMessage}</section> : null}

      <section className="billing-page__content billing-page__content--stack">
        <section className="billing-card">
          <div className="billing-card__header">
            <h2>{t("billing.accounts.title", "子账号")}</h2>
          </div>
          <div className="billing-table-wrap">
            <table className="billing-table">
              <thead>
                <tr>
                  <th>{t("billing.table.owner", "子账号")}</th>
                  <th>{t("billing.table.owner_id", "账号 ID")}</th>
                  <th>{t("billing.table.status", "状态")}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  className={`billing-table__row ${selectedOwnerID === "" ? "is-active" : ""}`}
                  onClick={() => setSelectedOwnerID("")}
                >
                  <td>{t("billing.account.all", "全部子账号")}</td>
                  <td>-</td>
                  <td>-</td>
                </tr>
                {accounts.map((account) => (
                  <tr
                    key={`${account.owner_id}-${account.owner_name}`}
                    className={`billing-table__row ${selectedOwnerID === account.owner_id ? "is-active" : ""}`}
                    onClick={() => setSelectedOwnerID(account.owner_id)}
                  >
                    <td>{account.owner_name || account.owner_id}</td>
                    <td>{account.owner_id || "-"}</td>
                    <td>{account.status || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="billing-card">
          <div className="billing-card__header">
            <h2>{t("billing.bills.title", "账单列表")}</h2>
            <span>{isLoading ? t("billing.loading", "账单加载中...") : `${bills.length}`}</span>
          </div>
          <div className="billing-table-wrap">
            {isLoading ? <div className="billing-card__placeholder">{t("billing.loading", "账单加载中...")}</div> : null}
            {!isLoading && bills.length === 0 ? <div className="billing-card__placeholder">{t("billing.empty", "当前筛选条件下暂无账单。")}</div> : null}
            {!isLoading && bills.length > 0 ? (
              <table className="billing-table billing-table--bills">
                <thead>
                  <tr>
                    <th>{t("billing.table.product", "产品")}</th>
                    <th>{t("billing.table.owner", "子账号")}</th>
                    <th>{t("billing.table.time", "时间范围")}</th>
                    <th>{t("billing.table.amount", "应付金额")}</th>
                    <th>{t("billing.table.action", "操作")}</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => (
                    <tr key={bill.bill_id} className={`billing-table__row ${selectedBillID === bill.bill_id ? "is-active" : ""}`}>
                      <td>{bill.product_zh || bill.product}</td>
                      <td>{bill.owner_name || bill.owner_id}</td>
                      <td>
                        {bill.expense_begin_time} - {bill.expense_end_time}
                      </td>
                      <td>
                        {bill.payable_amount} {bill.currency}
                      </td>
                      <td>
                        <button type="button" className="billing-link-btn" onClick={() => openBillDetail(bill.bill_id)}>
                          {t("billing.detail.view", "查看明细")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </div>
        </section>
      </section>

      {isDetailModalOpen ? (
        <section className="billing-modal" role="dialog" aria-modal="true" aria-label={t("billing.detail.title", "账单明细")}>
          <button type="button" className="billing-modal__backdrop" aria-label={t("billing.detail.close", "关闭")} onClick={() => setIsDetailModalOpen(false)} />
          <article className="billing-modal__panel">
            <header className="billing-modal__header">
              <div>
                <h3>{selectedBill?.product_zh || selectedBill?.product || t("billing.detail.title", "账单明细")}</h3>
                <p>
                  {selectedBill?.payable_amount || "-"} {selectedBill?.currency || "CNY"}
                </p>
              </div>
              <button type="button" className="billing-modal__close" aria-label={t("billing.detail.close", "关闭")} onClick={() => setIsDetailModalOpen(false)}>
                ×
              </button>
            </header>
            {isDetailLoading ? <div className="billing-card__placeholder">{t("billing.detail.loading", "明细加载中...")}</div> : null}
            {!isDetailLoading && details.length === 0 ? (
              <div className="billing-card__placeholder">{t("billing.detail.none", "当前账单暂无明细记录。")}</div>
            ) : null}
            {!isDetailLoading && details.length > 0 ? (
              <div className="billing-table-wrap">
                <table className="billing-table billing-table--detail">
                  <thead>
                    <tr>
                      <th>{t("billing.field.instance", "实例")}</th>
                      <th>{t("billing.table.detail_item", "明细项")}</th>
                      <th>{t("billing.field.count", "用量")}</th>
                      <th>{t("billing.field.price", "单价")}</th>
                      <th>{t("billing.table.amount", "应付金额")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.map((detail, index) => (
                      <tr key={`${detail.instance_no}-${detail.element}-${index}`} className="billing-table__row">
                        <td>{detail.instance_no || "-"}</td>
                        <td>{detail.config_name || detail.element || "-"}</td>
                        <td>{detail.count || "-"}</td>
                        <td>{detail.price ? `${detail.price}${detail.price_unit ? `/${detail.price_unit}` : ""}` : "-"}</td>
                        <td>
                          {detail.payable_amount || "-"} {detail.currency || "CNY"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </article>
        </section>
      ) : null}
    </main>
  );
}
