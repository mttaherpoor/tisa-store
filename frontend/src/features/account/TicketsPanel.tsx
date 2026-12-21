import { notify } from '../../shared/notifications';
import { isValidationError, notifyFormFailure } from '../../shared/api/action-feedback';
import { translate } from '../../shared/i18n';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { components } from '../../schema';
import { errorMessage, accountApi, allPages } from '../../shared/api/account-api';
import { AccountPanel, useAccountProfile } from './AccountPanel';

const endpoint = '/api/v1/tickets/';
const subjects = {
  technical: 'Technical issue',
  course: 'Course question',
  education: 'Learning support',
  payment: 'Payment',
  feedback: 'Feedback',
  other: 'Other',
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
    onError: notifyFormFailure,
    mutationFn: (data: { subject: FormDataEntryValue | null; message: FormDataEntryValue | null }) =>
      accountApi.request({ method: 'post', url: endpoint, data }),
    onSuccess: () => {
      notify.success(translate('Ticket submitted.'));
      void client.invalidateQueries({ queryKey: ['account'] });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutation.mutate({ subject: data.get('subject'), message: data.get('message') });
  }

  return <AccountPanel profile={profile} query={tickets}>
    <h2 className="account-heading">{translate('Support')}</h2>
    {mutation.isError && isValidationError(mutation.error) && <p className="notice notice-error" role="alert">{errorMessage(mutation.error)}</p>}
    <form onSubmit={submit} className="account-form">
      <label className="block">{translate('Subject')}<select className="site-field" name="subject">
        {Object.entries(subjects).map(([value, label]) => <option key={value} value={value}>{translate(label)}</option>)}
      </select></label>
      <label className="block">{translate('Message')}<textarea className="site-field" name="message" required maxLength={10000} rows={4} /></label>
      <button className="site-button site-button-primary" disabled={mutation.isPending}>{translate('Send ticket')}</button>
    </form>
    {!tickets.data?.length && <p className="account-empty account-muted">{translate('You have not submitted any tickets yet.')}</p>}
    {tickets.data?.map(ticket => <article key={ticket.id} className="account-box">
      <h3 className="text-lg">{translate(subjects[ticket.subject] ?? ticket.subject)}</h3>
      <p className="whitespace-pre-wrap break-words">{ticket.message}</p>
      <p>{ticket.status === 'c' ? translate('Closed') : ticket.status === 'p' ? translate('Under review') : translate('Open')}</p>
      {ticket.admin_reply && <p>{translate('Support reply:')}{' '}{ticket.admin_reply}</p>}
    </article>)}
  </AccountPanel>;
}
