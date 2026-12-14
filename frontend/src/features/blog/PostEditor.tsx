import { translate } from '../../shared/i18n';
import { useLayoutEffect, useRef } from 'react';
import { readPageData } from '../../shared/page-data';

type EditorData = {
  editing: boolean;
  staff: boolean;
  csrfToken: string;
  values: { title?: string; slug?: string; category?: number; status?: string; is_free_resource?: boolean };
  categories: { id: number; name: string }[];
  errors: string[];
  pdfName: string;
};

function ArticleBody() {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const template = document.getElementById('article-editor-widget');
    if (!(template instanceof HTMLTemplateElement) || !host.current) return;
    const widget = document.createElement('div');
    widget.append(template.content.cloneNode(true));
    host.current.append(widget);
    return () => widget.remove();
  }, []);
  return <div><label htmlFor="id_text">{translate('Article body')}</label><div className="article-editor-host" ref={host} /></div>;
}

export function PostEditor() {
  const data = readPageData<EditorData>();
  if (!data) return null;
  const { values, categories, csrfToken, editing, errors, pdfName, staff } = data;
  return <section className="mx-auto max-w-5xl px-4 py-12">
    <h1 className="mb-6 text-3xl font-bold">{editing ? translate('Edit article') : translate('Write a new article')}</h1>
    <div className="mb-4 flex flex-wrap gap-4">
      <a href="/blog/">{translate('Article list')}</a>
      {staff && <a href="/blog/add-category/">{translate('Create category')}</a>}
    </div>
    <form method="post" encType="multipart/form-data" noValidate className="space-y-4">
      <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken} />
      {errors.length > 0 && <ul role="alert">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
      <label className="block">{translate('Title')}<input name="title" className="site-field" defaultValue={values.title ?? ''} maxLength={100} required /></label>
      <label className="block">{translate('URL slug')}<input name="slug" className="site-field" readOnly value={values.slug ?? ''} /></label>
      <label className="block">{translate('Category')}<select name="category" className="site-field" required defaultValue={values.category ?? ''}>
        <option value="">{translate('Select a category')}</option>
        {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select></label>
      <ArticleBody />
      <label className="block">{translate('Status')}<select name="status" className="site-field" defaultValue={values.status ?? ''} required>
        <option value="">{translate('Select a status')}</option>
        <option value="pub">{translate('Published')}</option>
        <option value="drf">{translate('Draft')}</option>
      </select></label>
      {pdfName && <p>{translate('Current file')}{' '}{pdfName}</p>}
      <label className="block">{translate('PDF file')}<input name="pdf" className="site-field" type="file" accept="application/pdf,.pdf" /></label>
      {pdfName && <label className="block"><input type="checkbox" name="pdf-clear" />{' '}{translate('Remove current file')}</label>}
      <label className="block"><input type="checkbox" name="is_free_resource" defaultChecked={values.is_free_resource === true || String(values.is_free_resource).toLowerCase() === 'on'} />{' '}{translate('Free resource')}</label>
      <button type="submit" className="site-button site-button-success">{editing ? translate('Save changes') : translate('Save article')}</button>
    </form>
  </section>;
}
