import * as s from "@pos/shared";
import { route, audit, check, type API } from "../lib/router";
export function reports(app: API) {
  route(app, s.plan, "admin", async (sql, d, u) => {
    const [before] =
      await sql`select monthly_price,trial_days from platforms where id=1 for update`;
    await sql`update platforms set monthly_price=${d.monthly_price},trial_days=${d.trial_days},updated_at=now() where id=1`;
    await audit(sql, null, u.id, "platform.settings", { before, after: d });
    return { ok: true };
  });
  route(
    app,
    s.changes,
    "admin",
    async (sql, d) =>
      sql`select action,details,user_id,created_at from audit_logs where merchant_id=${d.id} and action like 'platform.%' order by id desc limit 100`,
  );
  route(app, s.manage, "admin", async (sql, d, u) => {
    const [m] =
      await sql`select * from merchants where id=${d.id} and xmin::text=${d.revision} for update`;
    check(
      m && ["approved", "pending"].includes(m.approval),
      "Data usaha berubah.",
      409,
    );
    if (d.action === "renew") {
      check(!m.suspended_at, "Usaha ditangguhkan.");
      const [{ monthly_price }] =
        await sql`select monthly_price from platforms where id=1`;
      // Add calendar months in Jakarta, clamp to last day, persist UTC.
      const [after] =
        await sql`update merchants set subscription_ends_at=(greatest(coalesce(subscription_ends_at,trial_ends_at),now()::timestamp)+interval '7 hours'+make_interval(months=>${d.months})-interval '7 hours'),approval='approved',updated_at=now() where id=${d.id} returning subscription_ends_at`;
      if (m.approval === "pending")
        await sql`update users set active=true where merchant_id=${d.id} and role='owner'`;
      await audit(sql, d.id, u.id, "platform.renew", {
        months: d.months,
        note: d.note,
        monthly_price,
        amount: d.amount ?? monthly_price * d.months,
        from: m.subscription_ends_at ?? m.trial_ends_at,
        to: after.subscription_ends_at,
      });
    } else {
      const suspend = d.action === "suspend";
      check(
        m.approval === "approved" && suspend === !m.suspended_at,
        "Status tidak cocok.",
      );
      await sql`update merchants set suspended_at=case when ${suspend} then now() end,updated_at=now() where id=${d.id}`;
      if (suspend)
        await sql`update users set session_version=session_version+1 where merchant_id=${d.id}`;
      await audit(sql, d.id, u.id, "platform." + d.action, { note: d.note });
    }
    return { ok: true };
  });
  route(app, s.report, "perm:dashboard|laporan", async (sql, d, u) => {
    const m = u.merchant_id,
      a = new Date(d.from + "T00:00:00+07:00"),
      b = new Date(+new Date(d.to + "T00:00:00+07:00") + 86400000);
    const rows =
      await sql`select x.*,coalesce((select sum(i.quantity*i.cost) from sale_items i where i.merchant_id=${m} and i.sale_id=x.id),0) as cost from sales x where x.merchant_id=${m} and x.created_at>=${a} and x.created_at<${b} order by x.id`;
    const top =
      await sql`select i.name,sum(i.quantity) units from sale_items i join sales x on x.id=i.sale_id and x.merchant_id=i.merchant_id where i.merchant_id=${m} and x.status='completed' and x.created_at>=${a} and x.created_at<${b} group by i.name order by units desc limit 10`;
    const low =
      await sql`select name,stock from products where merchant_id=${m} and track_stock and active and archived_at is null and stock<=low_stock_threshold order by stock limit 25`;
    const flows = await sql`select payment_method,
 coalesce((select sum(amount) from repair_deposits r where r.merchant_id=${m} and r.payment_method=p.payment_method and r.created_at>=${a} and r.created_at<${b}),0) deposits,
 coalesce((select sum(amount) from repair_deposits r where r.merchant_id=${m} and r.payment_method=p.payment_method and r.refunded_at>=${a} and r.refunded_at<${b}),0) returns,
 coalesce((select sum(total-deposit) from sales x where x.merchant_id=${m} and x.payment_method=p.payment_method and x.refunded_at>=${a} and x.refunded_at<${b}),0) refunds
 from (values('cash'),('qris')) as p(payment_method)`;
    const [count] = await sql`select id,state,revision,opened_at,closed_at,opened_by,closed_by,matched,delta,value
      from pos_stock_counts where merchant_id=${m} and state='closed' and closed_at>=${a} and closed_at<${b}
      order by closed_at desc,id desc limit 1`;
    return { rows, top, low, flows, count:count??null };
  });
}
