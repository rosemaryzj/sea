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
            limit: 20,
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
    if (!selectedBillID) {
      return;
    }
    let cancelled = false;
    async function loadDetails() {
      try {
        setIsDetailLoading(true);
        const result = await fetchBillingBillDetails(selectedBillID, {
          bill_period: billPeriod,
          owner_id: ownerKey(selectedOwnerID),
          limit: 50,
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
  }, [billPeriod, selectedBillID, selectedOwnerID, t]);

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

      <section className="billing-page__content">
        <aside className="billing-accounts">
          <button
            type="button"
            className={`billing-accounts__item${selectedOwnerID === "" ? " is-active" : ""}`}
            onClick={() => setSelectedOwnerID("")}
          >
            {t("billing.account.all", "全部子账号")}
          </button>
          {accounts.map((account) => (
            <button
              key={`${account.owner_id}-${account.owner_name}`}
              type="button"
              className={`billing-accounts__item${selectedOwnerID === account.owner_id ? " is-active" : ""}`}
              onClick={() => setSelectedOwnerID(account.owner_id)}
            >
              <span className="billing-accounts__name">{account.owner_name || account.owner_id}</span>
              <span className="billing-accounts__meta">{account.owner_id}</span>
            </button>
          ))}
        </aside>

        <section className="billing-bills">
          {isLoading ? <div className="billing-bills__placeholder">{t("billing.loading", "账单加载中...")}</div> : null}
          {!isLoading && bills.length === 0 ? (
            <div className="billing-bills__placeholder">{t("billing.empty", "当前筛选条件下暂无账单。")}</div>
          ) : null}
          {!isLoading &&
            bills.map((bill) => (
              <button
                key={bill.bill_id}
                type="button"
                className={`billing-bills__row${selectedBillID === bill.bill_id ? " is-active" : ""}`}
                onClick={() => setSelectedBillID(bill.bill_id)}
              >
                <span className="billing-bills__title">{bill.product_zh || bill.product}</span>
                <span className="billing-bills__owner">{bill.owner_name || bill.owner_id}</span>
                <span className="billing-bills__time">
                  {bill.expense_begin_time} - {bill.expense_end_time}
                </span>
                <span className="billing-bills__amount">
                  {bill.payable_amount} {bill.currency}
                </span>
              </button>
            ))}
        </section>

        <aside className="billing-details">
          {!selectedBill ? <div className="billing-details__placeholder">{t("billing.detail.empty", "请选择左侧账单查看详情。")}</div> : null}
          {selectedBill ? (
            <>
              <header className="billing-details__header">
                <h2>{selectedBill.product_zh || selectedBill.product}</h2>
                <p>
                  {selectedBill.payable_amount} {selectedBill.currency}
                </p>
              </header>
              {isDetailLoading ? <div className="billing-details__placeholder">{t("billing.detail.loading", "明细加载中...")}</div> : null}
              {!isDetailLoading && details.length === 0 ? (
                <div className="billing-details__placeholder">{t("billing.detail.none", "当前账单暂无明细记录。")}</div>
              ) : null}
              {!isDetailLoading &&
                details.map((detail, index) => (
                  <article className="billing-details__item" key={`${detail.bill_id}-${detail.instance_no}-${index}`}>
                    <div className="billing-details__line">
                      <span>{detail.config_name || detail.element || "-"}</span>
                      <span>
                        {detail.payable_amount} {detail.currency}
                      </span>
                    </div>
                    <div className="billing-details__meta">
                      {detail.instance_no ? `${t("billing.field.instance", "实例")}: ${detail.instance_no}` : ""}
                      {detail.price ? ` · ${t("billing.field.price", "单价")}: ${detail.price}${detail.price_unit ? `/${detail.price_unit}` : ""}` : ""}
                      {detail.count ? ` · ${t("billing.field.count", "用量")}: ${detail.count}` : ""}
                    </div>
                  </article>
                ))}
            </>
          ) : null}
        </aside>
      </section>
    </main>
  );
}

