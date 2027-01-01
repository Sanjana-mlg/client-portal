-- =============================================================================
-- WRNXT Client Portal — Sample Seed Data (Idempotent — Safe to Re-run)
-- =============================================================================
-- How to run:
--   Run AFTER 01_schema_and_rls.sql inside Supabase SQL Editor.
--   Uses fixed valid UUIDs so running it twice won't duplicate rows.
--   Does NOT depend on auth.users existing yet!
-- =============================================================================

-- Fixed Client IDs (also referenced in 03_assign_user_roles.sql):
--   Client A (Acme Retail)       : 11111111-1111-1111-1111-111111111111
--   Client B (BrightFit Studio)  : 22222222-2222-2222-2222-222222222222
--   Client C (Nova Corp)         : 33333333-3333-3333-3333-333333333333

INSERT INTO public.clients (id, name, company_code, industry, contact_email, contact_phone) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Client A (Acme Retail)', 'CLI-A', 'E-Commerce Retail', 'director@clienta.com', '+91-9876543210'),
  ('22222222-2222-2222-2222-222222222222', 'Client B (BrightFit Studio)', 'CLI-B', 'Fitness & Wellness', 'owner@clientb.com', '+91-9876500002'),
  ('33333333-3333-3333-3333-333333333333', 'Client C (Nova Corp)', 'CLI-C', 'B2B Manufacturing', 'ceo@clientc.com', '+91-9876500003')
ON CONFLICT (id) DO NOTHING;

-- Projects (All 5 service categories covered)
INSERT INTO public.projects (id, client_id, name, service_category, description, status, progress_percent, start_date, target_end_date) VALUES
  ('aaaa0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Website SEO', 'SEO', 'Monthly organic growth, blog publishing, on-page & technical SEO, and backlink outreach.', 'ONGOING', 72, '2026-09-01', '2027-03-31'),
  ('aaaa0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Company Website', 'WEBSITE_DEVELOPMENT', 'Next.js storefront redesign with faster checkout and mobile optimization.', 'ONGOING', 60, '2026-10-15', '2027-02-15'),
  ('bbbb0001-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Social Media', 'SOCIAL_MEDIA', 'Instagram reels, carousel creatives, content calendar, and community growth.', 'ONGOING', 65, '2026-10-01', '2027-03-31'),
  ('bbbb0002-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'Meta & Google Ads', 'DIGITAL_MARKETING', 'Lead generation campaigns targeting local studio memberships.', 'ONGOING', 52, '2026-11-01', '2027-04-30'),
  ('cccc0001-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'Corporate Website', 'WEBSITE_DEVELOPMENT', 'Delivered multi-page corporate website with product catalog.', 'COMPLETED', 100, '2026-06-01', '2026-10-30'),
  ('cccc0002-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'Inventory Portal', 'CUSTOM_SOFTWARE', 'Custom warehouse tracking software with distributor dashboards.', 'ONGOING', 45, '2026-11-10', '2027-05-01')
ON CONFLICT (id) DO NOTHING;

-- Visual Timeline Milestones
INSERT INTO public.milestones (id, client_id, project_id, title, description, status, due_date, completed_at) VALUES
  ('10000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Technical Audit & Fix Plan', 'Crawl errors, sitemap, and Core Web Vitals reviewed.', 'COMPLETED', '2026-10-05', '2026-10-03T10:00:00Z'),
  ('10000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'December Content Sprint (8 Blogs)', 'Publish 8 SEO-optimised product guide blogs.', 'COMPLETED', '2026-12-30', '2026-12-28T16:00:00Z'),
  ('10000001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Q1 Authority Backlink Drive', 'Acquire 15 high-DR industry backlinks.', 'IN_PROGRESS', '2027-02-28', NULL),
  ('10000001-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'aaaa0002-0000-0000-0000-000000000002', 'Checkout & Cart Redesign', 'Deploy new mobile-first checkout flow to staging.', 'UPCOMING', '2027-01-25', NULL)
ON CONFLICT (id) DO NOTHING;

-- Tasks (including 1 internal-only task that Client A will NEVER see)
INSERT INTO public.tasks (id, client_id, project_id, title, description, status, priority, completion_percent, due_date, is_client_visible) VALUES
  ('20000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Publish "How to Choose the Right Product" blog', 'Target primary commercial keyword and add internal links.', 'DONE', 'HIGH', 100, '2026-12-28', true),
  ('20000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Update schema markup on top 15 product pages', NULL, 'IN_PROGRESS', 'MEDIUM', 60, '2027-01-10', true),
  ('20000001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaa0002-0000-0000-0000-000000000002', 'Fix mobile header overlap on Safari', NULL, 'IN_REVIEW', 'HIGH', 85, '2027-01-06', true),
  ('20000001-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'aaaa0002-0000-0000-0000-000000000002', 'Internal pricing review for Phase 2 CMS add-on', 'Strictly internal — hidden from client dashboard.', 'TODO', 'LOW', 0, NULL, false),
  ('20000002-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbb0001-0000-0000-0000-000000000001', 'Design New Year Fitness Challenge carousel', NULL, 'IN_REVIEW', 'HIGH', 90, '2027-01-03', true)
ON CONFLICT (id) DO NOTHING;

-- Daily Updates & Searchable Project History (Matches PDF examples + 1 private internal note)
INSERT INTO public.activity_updates (id, client_id, project_id, author_name, title, description, service_category, activity_type, external_url, keywords, status, work_date, is_client_visible) VALUES
  ('30000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Ananya Sharma', 'Blog published', 'How to Choose the Right Product. Published a new SEO-optimised blog with FAQ schema and internal links.', 'SEO', 'BLOG_PUBLISHED', 'https://clienta.example.com/blog/how-to-choose-the-right-product', 'blog, product guide, seo, buying guide', 'COMPLETED', '2026-12-28', true),
  ('30000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Ananya Sharma', 'On-page SEO completed', 'Product page meta titles and descriptions updated across 24 priority SKUs.', 'SEO', 'ON_PAGE_SEO', 'https://clienta.example.com/products', 'meta titles, meta descriptions, on-page seo, product pages', 'COMPLETED', '2026-12-24', true),
  ('30000001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Ananya Sharma', 'Technical SEO', 'Sitemap and indexing issues reviewed. Resubmitted XML sitemap in Search Console.', 'SEO', 'TECHNICAL_SEO', 'https://clienta.example.com/sitemap.xml', 'sitemap, indexing, technical seo, search console', 'COMPLETED', '2026-12-20', true),
  ('30000001-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Ananya Sharma', 'Guest post backlink acquired', 'Published outreach article on RetailInsights (DR 64) linking to the winter collection page.', 'SEO', 'BACKLINK', 'https://retailinsights.example.com/2026/smart-buying-trends', 'backlink, outreach, dr64, retail', 'COMPLETED', '2026-12-12', true),
  -- Strictly private internal note (RLS hides this from Client A!)
  ('30000001-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'WRNXT Admin', 'INTERNAL: Retainer renewal margin & server delay discussion', 'Confidential agency note: keep margin at 35% and resolve staging lag before next sprint call.', 'SEO', 'INTERNAL_NOTE', NULL, 'internal, pricing, confidential', 'IN_PROGRESS', '2026-12-29', false),
  ('30000001-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'aaaa0002-0000-0000-0000-000000000002', 'Vikram Nair', 'Product filter drawer shipped to staging', 'Added price, category, and rating filters with faster API caching.', 'WEBSITE_DEVELOPMENT', 'FEATURE', 'https://staging.clienta.example.com/shop', 'filter, frontend, nextjs, staging', 'COMPLETED', '2026-12-27', true),
  ('30000002-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbb0001-0000-0000-0000-000000000001', 'Rohan Mehta', 'Instagram Reel published: 5-Minute Morning Mobility', 'Published trending audio reel; reached 14.2K organic views in 48 hours.', 'SOCIAL_MEDIA', 'REEL', 'https://instagram.com/brightfit.example/reel/mobility-5min', 'reel, instagram, fitness, organic reach', 'COMPLETED', '2026-12-26', true),
  ('30000003-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'cccc0002-0000-0000-0000-000000000002', 'Vikram Nair', 'Inventory barcode scanner API v1.2 deployed', 'Reduced scan lookup latency by 40% and passed 48 automated integration tests.', 'CUSTOM_SOFTWARE', 'RELEASE', NULL, 'barcode, api, release, testing', 'COMPLETED', '2026-12-28', true)
ON CONFLICT (id) DO NOTHING;

-- Deliverables (Links + 1 internal cost sheet hidden from Client A)
INSERT INTO public.deliverables (id, client_id, project_id, activity_update_id, title, description, kind, category, url, is_client_visible) VALUES
  ('d1000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', '30000001-0000-0000-0000-000000000001', 'Blog: How to Choose the Right Product', 'Live SEO-optimised article URL.', 'LINK', 'BLOG', 'https://clienta.example.com/blog/how-to-choose-the-right-product', true),
  ('d1000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', NULL, 'December 2026 Backlink Sheet', 'Verified backlink outreach tracker.', 'LINK', 'BACKLINK', 'https://retailinsights.example.com/2026/smart-buying-trends', true),
  ('d1000001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', NULL, 'INTERNAL: Agency Keyword Cost Breakdown', 'Private cost sheet.', 'LINK', 'DOCUMENT', 'https://internal.wrnxt.example/cost-sheet', false),
  ('d2000001-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbb0001-0000-0000-0000-000000000001', NULL, 'December Creative Calendar PDF', NULL, 'LINK', 'CREATIVE', 'https://assets.wrnxt.example/clientb/dec-calendar.pdf', true)
ON CONFLICT (id) DO NOTHING;

-- Monthly & Weekly Reports (Includes Nov vs Dec 2026 SEO Comparison from PDF)
INSERT INTO public.reports (id, client_id, project_id, type, service_category, title, summary, highlights, period_start, period_end, report_month, metrics, is_client_visible) VALUES
  ('40000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'MONTHLY', 'SEO',
   'Monthly SEO Performance | October 2026', 'Baseline audit completed and initial blog cadence established.',
   'Fixed 19 crawl errors; published 4 foundation blogs.', '2026-10-01', '2026-10-31', '2026-10',
   '[
     {"key":"organic_clicks","label":"Organic clicks","value":9200,"previousValue":8400,"changePercent":9.5,"changeText":"↑ 9.5%","direction":"up"},
     {"key":"impressions","label":"Impressions","value":68100,"previousValue":62500,"changePercent":9.0,"changeText":"↑ 9.0%","direction":"up"},
     {"key":"keywords_ranking","label":"Keywords ranking","value":108,"previousValue":96,"unit":"keywords","changePercent":12.5,"changeText":"↑ 12 keywords","direction":"up"},
     {"key":"published_blogs","label":"Published blogs","value":4,"previousValue":2,"unit":"blogs","changePercent":100,"changeText":"↑ 2 blogs","direction":"up"}
   ]'::jsonb, true),
  ('40000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'MONTHLY', 'SEO',
   'Monthly SEO Performance | November 2026', 'Strong impression growth after product meta optimization wave.',
   'Published 5 blogs; added 14 ranking keywords.', '2026-11-01', '2026-11-30', '2026-11',
   '[
     {"key":"organic_clicks","label":"Organic clicks","value":10506,"previousValue":9200,"changePercent":14.2,"changeText":"↑ 14.2%","direction":"up"},
     {"key":"impressions","label":"Impressions","value":76827,"previousValue":68100,"changePercent":12.8,"changeText":"↑ 12.8%","direction":"up"},
     {"key":"keywords_ranking","label":"Keywords ranking","value":122,"previousValue":108,"unit":"keywords","changePercent":13.0,"changeText":"↑ 14 keywords","direction":"up"},
     {"key":"published_blogs","label":"Published blogs","value":5,"previousValue":4,"unit":"blogs","changePercent":25.0,"changeText":"↑ 1 blog","direction":"up"}
   ]'::jsonb, true),
  ('40000001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'MONTHLY', 'SEO',
   'Monthly SEO Performance | December 2026', 'Best month yet: clicks jumped 18.5% vs November driven by product guides and sitemap cleanup.',
   '8 SEO blogs published, 24 product meta titles refreshed, DR 64 backlink acquired.', '2026-12-01', '2026-12-31', '2026-12',
   '[
     {"key":"organic_clicks","label":"Organic clicks","value":12450,"previousValue":10506,"changePercent":18.5,"changeText":"↑ 18.5%","direction":"up"},
     {"key":"impressions","label":"Impressions","value":86200,"previousValue":76827,"changePercent":12.2,"changeText":"↑ 12.2%","direction":"up"},
     {"key":"keywords_ranking","label":"Keywords ranking","value":145,"previousValue":122,"unit":"keywords","changePercent":18.9,"changeText":"↑ 23 keywords","direction":"up"},
     {"key":"published_blogs","label":"Published blogs","value":8,"previousValue":5,"unit":"blogs","changePercent":60.0,"changeText":"↑ 3 blogs","direction":"up"}
   ]'::jsonb, true),
  ('40000001-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'WEEKLY', 'SEO',
   'Weekly SEO Summary | Week 4 Dec 2026', 'Published final December blog, updated 24 meta descriptions, and verified Search Console sitemap.',
   '3 completed deliverables; zero critical indexing errors.', '2026-12-22', '2026-12-28', NULL,
   '[{"key":"blogs_week","label":"Blogs published","value":1},{"key":"pages_optimized","label":"Pages optimized","value":24}]'::jsonb, true),
  ('40000002-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbb0002-0000-0000-0000-000000000002', 'MONTHLY', 'DIGITAL_MARKETING',
   'Monthly Ads Performance | December 2026', 'Strong lead volume from local Instagram reels retargeting.',
   NULL, '2026-12-01', '2026-12-31', '2026-12',
   '[
     {"key":"reach","label":"Reach","value":118400,"previousValue":92000,"changePercent":28.7,"changeText":"↑ 28.7%","direction":"up"},
     {"key":"leads","label":"Leads","value":214,"previousValue":168,"unit":"leads","changePercent":27.4,"changeText":"↑ 46 leads","direction":"up"}
   ]'::jsonb, true)
ON CONFLICT (id) DO NOTHING;

-- Pending Approval Requests
INSERT INTO public.approval_requests (id, client_id, project_id, title, description, service_category, external_url, status, due_date) VALUES
  ('50000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'January Blog Topic & Outline Approval', 'Please review the proposed outline for "Top 10 Winter Maintenance Tips" before we start writing.', 'SEO', 'https://docs.wrnxt.example/clienta/jan-blog-outline', 'PENDING', '2027-01-05'),
  ('50000002-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbb0001-0000-0000-0000-000000000001', 'New Year Fitness Challenge Carousel Creative', '6-slide Instagram carousel ready for posting on Jan 2. Please approve or request caption edits.', 'SOCIAL_MEDIA', 'https://assets.wrnxt.example/clientb/new-year-carousel-preview', 'PENDING', '2027-01-02')
ON CONFLICT (id) DO NOTHING;

-- Sample Comments (1 public, 1 internal hidden from Client A)
INSERT INTO public.comments (id, client_id, project_id, author_name, author_role, activity_update_id, approval_request_id, body, is_internal) VALUES
  ('c1000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Arjun Kapoor', 'CLIENT', '30000001-0000-0000-0000-000000000001', NULL, 'Great article! Please also link our clearance section in the final paragraph.', false),
  ('c1000001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'WRNXT Admin', 'ADMIN', NULL, '50000001-0000-0000-0000-000000000001', 'INTERNAL: Keep keyword density light for this piece.', true),
  ('c2000001-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'bbbb0001-0000-0000-0000-000000000001', 'Neha Kulkarni', 'CLIENT', NULL, '50000002-0000-0000-0000-000000000001', 'Slide 1 looks awesome! Checking slide 4 copy with our trainer.', false)
ON CONFLICT (id) DO NOTHING;
