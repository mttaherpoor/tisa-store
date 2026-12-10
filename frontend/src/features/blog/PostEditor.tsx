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
  return <div><label htmlFor="id_text">متن مقاله</label><div className="article-editor-host" ref={host} /></div>;
}

export function PostEditor() {
  const data = readPageData<EditorData>();
  if (!data) return null;
  const { values, categories, csrfToken, editing, errors, pdfName, staff } = data;
  return <section className="mx-auto max-w-5xl px-4 py-12">
    <h1 className="mb-6 text-3xl font-bold">{editing ? 'ویرایش مقاله' : 'نوشتن مقاله جدید'}</h1>
    <div className="mb-4 flex flex-wrap gap-4">
      <a href="/blog/">فهرست مقاله‌ها</a>
      {staff && <a href="/blog/add-category/">ایجاد دسته‌بندی</a>}
    </div>
    <form method="post" encType="multipart/form-data" noValidate className="space-y-4">
      <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken} />
      {errors.length > 0 && <ul role="alert">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
      <label className="block">عنوان<input name="title" className="form-control" defaultValue={values.title ?? ''} maxLength={100} required /></label>
      <label className="block">شناسهٔ نشانی<input name="slug" className="form-control" readOnly value={values.slug ?? ''} /></label>
      <label className="block">دسته‌بندی<select name="category" className="form-select" required defaultValue={values.category ?? ''}>
        <option value="">انتخاب دسته‌بندی</option>
        {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select></label>
      <ArticleBody />
      <label className="block">وضعیت<select name="status" className="form-select" defaultValue={values.status ?? ''} required>
        <option value="">انتخاب وضعیت</option>
        <option value="pub">منتشرشده</option>
        <option value="drf">پیش‌نویس</option>
      </select></label>
      {pdfName && <p>فایل فعلی {pdfName}</p>}
      <label className="block">فایل PDF<input name="pdf" className="form-control" type="file" accept="application/pdf,.pdf" /></label>
      {pdfName && <label className="block"><input type="checkbox" name="pdf-clear" /> حذف فایل فعلی</label>}
      <label className="block"><input type="checkbox" name="is_free_resource" defaultChecked={values.is_free_resource === true || String(values.is_free_resource).toLowerCase() === 'on'} /> منبع رایگان</label>
      <button type="submit" className="btn btn-success">{editing ? 'ذخیره تغییرات' : 'ذخیره مقاله'}</button>
    </form>
  </section>;
}
