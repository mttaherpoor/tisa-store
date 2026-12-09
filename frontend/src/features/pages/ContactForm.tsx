import { readPageData } from '../../shared/page-data';

type FieldName = 'name' | 'email' | 'message';
type ContactData = {
  csrfToken: string;
  values: Record<FieldName, string>;
  errors: Partial<Record<FieldName | '__all__', string[]>>;
};

export function ContactForm() {
  const data = readPageData<ContactData>();
  if (!data) return null;
  const fa = document.documentElement.lang.startsWith('fa');
  return <form method="post" className="space-y-4">
    <input type="hidden" name="csrfmiddlewaretoken" value={data.csrfToken} />
    {data.errors.__all__?.map(error => <p role="alert" key={error}>{error}</p>)}
    {(['name', 'email', 'message'] as const).map(field => {
      const label = { name: fa ? 'نام' : 'Name', email: fa ? 'ایمیل' : 'Email', message: fa ? 'پیام' : 'Message' }[field];
      const errors = data.errors[field];
      const attrs = {
        id: `contact-${field}`, name: field, required:true, defaultValue:data.values[field],
        className:'form-control', 'aria-invalid': Boolean(errors),
        'aria-describedby': errors ? `contact-${field}-error` : undefined,
      };
      return <div key={field}>
        <label htmlFor={attrs.id}>{label}</label>
        {field === 'message' ? <textarea {...attrs} rows={6} /> : <input {...attrs} type={field === 'email' ? 'email' : 'text'} autoComplete={field} maxLength={field === 'name' ? 100 : 320} />}
        {errors && <p id={attrs['aria-describedby']} role="alert">{errors.join(' ')}</p>}
      </div>;
    })}
    <button className="btn btn-success" type="submit">{fa ? 'ارسال پیام' : 'Send message'}</button>
  </form>;
}
