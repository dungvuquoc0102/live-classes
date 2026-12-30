-- db.sql
CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  price INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO courses (slug, title, description, price) VALUES
  ('html-css', 'HTML CSS từ số 0', 'Dựng giao diện web đầu tiên của bạn.', 299000),
  ('javascript', 'JavaScript nền tảng', 'Hiểu JavaScript qua ví dụ thực tế.', 499000),
  ('nextjs', 'Next.js Fullstack', 'Xây và đưa một trang web lên Internet.', 899000)
ON CONFLICT (slug) DO NOTHING;
