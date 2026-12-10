import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { components } from '../../schema';
import { accountApi, allPages } from '../../shared/api/account-api';
import { AccountChangeStatus, AccountPanel, useAccountProfile } from './AccountPanel';

const endpoint = '/api/v1/tickets/';
const subjects = {
  technical: 'مشکل فنی',
  course: 'پرسش درباره دوره',
  education: 'پشتیبانی آموزشی',
  payment: 'پرداخت',
  feedback: 'پیشنهاد',
  other: 'سایر',
};

export function TicketsPanel() {
  const client = useQueryClient();
  const profile = useAccountProfile();
  const tickets = useQuery({
    queryKey: ['account', 'tickets'],
    queryFn: () => allPages<components['schemas']['Ticket']>(endpoint),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (data: { subject: FormDataEntryValue | null; message: FormDataEntryValue | null }) =>
      accountApi.request({ method: 'post', url: endpoint, data }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['account'] }); },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutation.mutate({ subject: data.get('subject'), message: data.get('message') });
  }

  return <AccountPanel profile={profile} query={tickets}>
    <AccountChangeStatus saved={mutation.isSuccess} failed={mutation.isError} error={mutation.error} />
    <form onSubmit={submit} className="space-y-4">
      <label className="block">موضوع<select className="form-select" name="subject">
        {Object.entries(subjects).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label className="block">پیام<textarea className="form-control" name="message" required maxLength={10000} rows={4} /></label>
      <button disabled={mutation.isPending}>ارسال تیکت</button>
    </form>
    {!tickets.data?.length && <p>هنوز تیکتی ثبت نکرده‌اید.</p>}
    {tickets.data?.map(ticket => <article key={ticket.id} className="p-4">
      <h3 className="text-lg">{ticket.subject}</h3>
      <p>{ticket.message}</p>
      <p>{ticket.status === 'c' ? 'بسته' : ticket.status === 'p' ? 'در حال بررسی' : 'باز'}</p>
      {ticket.admin_reply && <p>پاسخ پشتیبانی: {ticket.admin_reply}</p>}
    </article>)}
  </AccountPanel>;
}
