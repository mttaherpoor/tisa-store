import { useQuery } from '@tanstack/react-query';
import { accountApi } from './api/account-api';

export type PublicLink = { label: string; url: string };
export type Hero = { title: string; subtitle: string; description: string; desktop_image: string | null; mobile_image: string | null; primary_button_label: string; primary_button_url: string; secondary_button_label: string; secondary_button_url: string };
export type SiteSettings = {
  configured: boolean; sections_configured: boolean; site_name: string; site_name_en: string;
  site_description: string; logo: string | null; logo_dark: string | null; favicon: string | null;
  default_og_image: string | null; seo_title: string; seo_description: string; robots_index_enabled: boolean;
  support_phone: string; support_email: string; support_telegram: string; contact_address: string; working_hours: string;
  footer_description: string; copyright_text: string; show_hero: boolean; show_banners: boolean;
  show_featured_products: boolean; show_social_links: boolean; social_links: PublicLink[];
  footer_groups: { title: string; links: PublicLink[] }[]; hero: Hero | null;
  banners: { title: string; description: string; desktop_image: string | null; mobile_image: string | null; target_url: string; placement: string }[];
  sections: { section_key: string; title: string }[];
};

export function useSiteSettings() {
  return useQuery({
    queryKey: ['public-site-settings'],
    queryFn: async ({ signal }) => (await accountApi.get<SiteSettings>('/api/v1/site-settings/', { signal })).data,
    staleTime: 60_000,
    retry: false,
  });
}
