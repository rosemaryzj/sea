import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n/provider";
import { fetchBillingAccounts, fetchBillingBillDetails, fetchBillingBills } from "../lib/billingApi";
import type { BillingAccountItem, BillingBillDetailItem, BillingBillItem } from "../types/billing";

const ACCOUNT_PAGE_SIZE = 10;
const BILL_PAGE_SIZE = 10;
const DETAIL_PAGE_SIZE = 10;

function currentBillPeriod() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

function ownerKey(value: string | undefined) {
  return value && value.trim() ? value : "";
}

function pageCount(total: number, pageSize: number) {
  return Math.max(1, Math.ceil(Math.max(0, total) / pageSize));
}

function safePage(page: number, total: number, pageSize: number) {
  return Math.min(Math.max(0, page), pageCount(total, pageSize) - 1);
}

function toExpenseDate(value: string) {
  const date = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
}

type PagerProps = {
  page: number;
  pageSize: number;
  total: number;
  onChange: (next: number) => void;
  label: string;
};

function BillingPager({ page, pageSize, total, onChange, label }: PagerProps) {
  const totalPages = pageCount(total, pageSize);
  const atFirst = page <= 0;
  const atLast = page >= totalPages - 1;
  return (
    <div className="billing-pager" aria-label={label}>
      <button type="button" className="billing-pager__btn" disabled={atFirst} onClick={() => onChange(page - 1)}>
        {"<"}
      </button>
      <span className="billing-pager__text">
        {page + 1}/{totalPages}
      </span>
      <button type="button" className="billing-pager__btn" disabled={atLast} onClick={() => onChange(page + 1)}>
        {">"}
      </button>
    </div>
  );
}

export default function BillingPage() {
  const { t } = useI18n();
  const [billPeriod, setBillPeriod] = useState(currentBillPeriod());
  const [accounts, setAccounts] = useState<BillingAccountItem[]>([]);
  const [accountsTotal, setAccountsTotal] = useState(0);
  const [accountPage, setAccountPage] = useState(0);
  const [selectedOwnerID, setSelectedOwnerID] = useState("");
  const [bills, setBills] = useState<BillingBillItem[]>([]);
  const [billsTotal, setBillsTotal] = useState(0);
  const [billPage, setBillPage] = useState(0);
  const [selectedBillID, setSelectedBillID] = useState("");
  const [details, setDetails] = useState<BillingBillDetailItem[]>([]);
  const [detailsTotal, setDetailsTotal] = useState(0);
  const [detailSummaryAmount, setDetailSummaryAmount] = useState("");
  const [detailSummaryCurrency, setDetailSummaryCurrency] = useState("CNY");
  const [detailPage, setDetailPage] = useState(0);
  const [scopeNote, setScopeNote] = useState("");
  const [isAccountsLoading, setIsAccountsLoading] = useState(true);
  const [isBillsLoading, setIsBillsLoading] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const selectedBill = useMemo(() => bills.find((item) => item.bill_id === selectedBillID), [bills, selectedBillID]);

  useEffect(() => {
    let cancelled = false;
    async function loadAccounts() {
      try {
        setIsAccountsLoading(true);
        setErrorMessage("");
        const result = await fetchBillingAccounts({
          limit: ACCOUNT_PAGE_SIZE,
          offset: accountPage * ACCOUNT_PAGE_SIZE
        });
        if (cancelled) {
          return;
        }
        setAccounts(result.items || []);
        setAccountsTotal(result.total || 0);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : t("billing.error.load", "账单加载失败，请稍后重试。"));
          setAccounts([]);
          setAccountsTotal(0);
        }
      } finally {
        if (!cancelled) {
          setIsAccountsLoading(false);
        }
      }
    }
    void loadAccounts();
    return () => {
      cancelled = true;
    };
  }, [accountPage, t]);

  useEffect(() => {
    if (accounts.length === 0) {
      setSelectedOwnerID("");
      return;
    }
    if (!selectedOwnerID || !accounts.some((account) => account.owner_id === selectedOwnerID)) {
      setSelectedOwnerID(accounts[0].owner_id);
      setBillPage(0);
      setDetailPage(0);
      setSelectedBillID("");
    }
  }, [accounts, selectedOwnerID]);

  useEffect(() => {
    if (!ownerKey(selectedOwnerID)) {
      setBills([]);
      setBillsTotal(0);
      setScopeNote("");
      setSelectedBillID("");
      setDetails([]);
      setDetailsTotal(0);
      setDetailSummaryAmount("");
      setDetailSummaryCurrency("CNY");
      return;
    }
    let cancelled = false;
    async function loadBills() {
      try {
        setIsBillsLoading(true);
        setErrorMessage("");
        const result = await fetchBillingBills({
          bill_period: billPeriod,
          owner_id: ownerKey(selectedOwnerID),
          limit: BILL_PAGE_SIZE,
          offset: billPage * BILL_PAGE_SIZE
        });
        if (cancelled) {
          return;
        }
        setBills(result.items || []);
        setBillsTotal(result.total || 0);
        setScopeNote(result.data_scope_note || "");
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : t("billing.error.load", "账单加载失败，请稍后重试。"));
          setBills([]);
          setBillsTotal(0);
        }
      } finally {
        if (!cancelled) {
          setIsBillsLoading(false);
        }
      }
    }
    void loadBills();
    return () => {
      cancelled = true;
    };
  }, [billPeriod, selectedOwnerID, billPage, t]);

  useEffect(() => {
    if (bills.length === 0) {
      setSelectedBillID("");
      return;
    }
    if (!selectedBillID || !bills.some((bill) => bill.bill_id === selectedBillID)) {
      setSelectedBillID(bills[0].bill_id);
      setDetailPage(0);
    }
  }, [bills, selectedBillID]);

  useEffect(() => {
    if (!selectedBillID || !selectedBill) {
      setDetails([]);
      setDetailsTotal(0);
      return;
    }
    const currentBill = selectedBill;
    const selectedExpenseDate = toExpenseDate(currentBill.expense_begin_time || "");
    let cancelled = false;
    async function loadDetails() {
      try {
        setIsDetailLoading(true);
        setErrorMessage("");
        const result = await fetchBillingBillDetails(selectedBillID, {
          bill_period: billPeriod,
          owner_id: ownerKey(currentBill.owner_id),
          product: currentBill.product,
          business_mode: currentBill.business_mode,
          expense_date: selectedExpenseDate,
          limit: DETAIL_PAGE_SIZE,
          offset: detailPage * DETAIL_PAGE_SIZE
        });
        if (cancelled) {
          return;
        }
        setDetails(result.items || []);
        setDetailsTotal(result.total || 0);
        setDetailSummaryAmount(result.summary_payable_amount || "");
        setDetailSummaryCurrency(result.summary_currency || "CNY");
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : t("billing.error.detail", "账单明细加载失败，请稍后重试。"));
          setDetails([]);
          setDetailsTotal(0);
          setDetailSummaryAmount("");
          setDetailSummaryCurrency("CNY");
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
  }, [billPeriod, selectedBill, selectedBillID, detailPage, t]);

  useEffect(() => {
    setBillPage((page) => safePage(page, billsTotal, BILL_PAGE_SIZE));
  }, [billsTotal]);

  useEffect(() => {
    setAccountPage((page) => safePage(page, accountsTotal, ACCOUNT_PAGE_SIZE));
  }, [accountsTotal]);

  useEffect(() => {
    setDetailPage((page) => safePage(page, detailsTotal, DETAIL_PAGE_SIZE));
  }, [detailsTotal]);

  return (
    <main className="billing-page">
      <header className="billing-page__header">
        <div className="billing-page__title-group">
          <h1>{t("billing.title", "账单")}</h1>
          <p>{scopeNote || t("billing.scope", "展示当前平台 AK/SK 可见范围内的账单数据。")}</p>
        </div>
        <label className="billing-page__period">
          <span>{t("billing.period", "账期")}</span>
          <input
            type="month"
            value={billPeriod}
            onChange={(event) => {
              setBillPeriod(event.target.value);
              setBillPage(0);
              setDetailPage(0);
            }}
          />
        </label>
      </header>

      {errorMessage ? <section className="billing-page__error">{errorMessage}</section> : null}

      <section className="billing-page__split">
        <section className="billing-card billing-card--left">
          <div className="billing-card__header">
            <h2>{t("billing.accounts.title", "子账号")}</h2>
            <span>{isAccountsLoading ? t("billing.loading", "账单加载中...") : `${accountsTotal}`}</span>
          </div>
          <div className="billing-table-wrap">
            {isAccountsLoading ? <div className="billing-card__placeholder">{t("billing.loading", "账单加载中...")}</div> : null}
            {!isAccountsLoading && accounts.length === 0 ? (
              <div className="billing-card__placeholder">{t("billing.accounts.empty", "暂无子账号。")}</div>
            ) : null}
            {!isAccountsLoading && accounts.length > 0 ? (
              <table className="billing-table">
                <thead>
                  <tr>
                    <th>{t("billing.table.owner", "子账号")}</th>
                    <th>{t("billing.table.owner_id", "账号 ID")}</th>
                    <th>{t("billing.table.status", "状态")}</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => (
                    <tr
                      key={`${account.owner_id}-${account.owner_name}`}
                      className={`billing-table__row ${selectedOwnerID === account.owner_id ? "is-active" : ""}`}
                      onClick={() => {
                        setSelectedOwnerID(account.owner_id);
                        setBillPage(0);
                        setSelectedBillID("");
                        setDetailPage(0);
                      }}
                    >
                      <td>{account.owner_name || account.owner_id}</td>
                      <td>{account.owner_id || "-"}</td>
                      <td>{account.status || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </div>
          <BillingPager
            page={accountPage}
            pageSize={ACCOUNT_PAGE_SIZE}
            total={accountsTotal}
            onChange={(next) => setAccountPage(safePage(next, accountsTotal, ACCOUNT_PAGE_SIZE))}
            label={t("billing.accounts.title", "子账号")}
          />
        </section>

        <section className="billing-right">
          <section className="billing-card">
            <div className="billing-card__header">
              <h2>{t("billing.bills.title", "账单列表")}</h2>
              <span>{isBillsLoading ? t("billing.loading", "账单加载中...") : `${billsTotal}`}</span>
            </div>
            <div className="billing-table-wrap">
              {isBillsLoading ? <div className="billing-card__placeholder">{t("billing.loading", "账单加载中...")}</div> : null}
              {!isBillsLoading && bills.length === 0 ? <div className="billing-card__placeholder">{t("billing.empty", "当前筛选条件下暂无账单。")}</div> : null}
              {!isBillsLoading && bills.length > 0 ? (
                <table className="billing-table">
                  <thead>
                    <tr>
                      <th>{t("billing.table.product", "产品")}</th>
                      <th>{t("billing.table.time", "时间范围")}</th>
                      <th>{t("billing.table.amount", "应付金额")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bills.map((bill) => (
                      <tr
                        key={bill.bill_id}
                        className={`billing-table__row ${selectedBillID === bill.bill_id ? "is-active" : ""}`}
                        onClick={() => {
                          setSelectedBillID(bill.bill_id);
                          setDetailPage(0);
                        }}
                      >
                        <td>{bill.product_zh || bill.product}</td>
                        <td>
                          {bill.expense_begin_time} - {bill.expense_end_time}
                        </td>
                        <td>
                          {bill.payable_amount} {bill.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </div>
            <BillingPager
              page={billPage}
              pageSize={BILL_PAGE_SIZE}
              total={billsTotal}
              onChange={(next) => setBillPage(safePage(next, billsTotal, BILL_PAGE_SIZE))}
              label={t("billing.bills.title", "账单列表")}
            />
          </section>

          <section className="billing-card">
            <div className="billing-card__header">
              <h2>{t("billing.detail.title", "账单明细")}</h2>
              <span>
                {detailSummaryAmount ? `${detailSummaryAmount} ${detailSummaryCurrency}` : selectedBill ? `${selectedBill.payable_amount} ${selectedBill.currency}` : "-"}
              </span>
            </div>
            <div className="billing-table-wrap">
              {isDetailLoading ? <div className="billing-card__placeholder">{t("billing.detail.loading", "明细加载中...")}</div> : null}
              {!isDetailLoading && details.length === 0 ? (
                <div className="billing-card__placeholder">{t("billing.detail.none", "当前账单暂无明细记录。")}</div>
              ) : null}
              {!isDetailLoading && details.length > 0 ? (
                <table className="billing-table">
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
              ) : null}
            </div>
            <BillingPager
              page={detailPage}
              pageSize={DETAIL_PAGE_SIZE}
              total={detailsTotal}
              onChange={(next) => setDetailPage(safePage(next, detailsTotal, DETAIL_PAGE_SIZE))}
              label={t("billing.detail.title", "账单明细")}
            />
          </section>
        </section>
      </section>
    </main>
  );
}
