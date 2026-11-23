# Lộ trình lớp k20

Nguồn: `/Users/vuquocdung/f8/live-classes/lesson-materials/roadmap.md`. Đây là lộ trình chung hiện có, chưa xác nhận phân bổ theo buổi cho lớp. Không dùng danh sách dưới đây làm bằng chứng đã dạy.

# Roadmap

## Module 1: Định hướng và nền tảng Web

- Learnning orientation
  - Fullstack Web Roadmap
  - Effective programming learning methods
- Web fundamentals
  - Model Client-Server
  - Network
  - Tools
  - Extensions
  - Filesystem
  - Code comments

## Module 2: HTML - Xương sống của website

- Introduction
  - HyperText Markup Language
  - File .html
  - Browser read
  - Simple HTML structure
  - Favicon
- Tools
  - VS Code
  - Browser
- Syntax
  - Element
  - Attributes
- Semantic and non-semantic elements
- Entity: Special characters in HTML
- Tag types
  - Layout
  - Heading
  - Paragraph
  - List
  - Fomatting
  - Quotation and Citation
  - Computercode
  - Link
  - Media
  - Form
  - Table
- Block and Inline elements

## Module 3: CSS - Làm đẹp giao diện website

- Introduction
  - Cascading Style Sheets
  - File .css
  - Browser read
  - Where to use CSS: Inline, Internal, External
- Syntax
  - Rule
  - Selector
    - Simple selectors
    - Combinators
    - Pseudo-classes
    - Pseudo-elements
    - Attribute selectors
- Inheritance
  - Inherited properties
  - Non-inherited properties
  - inherit and initial keywords
- Specificity
  - Later > Earlier
  - Inline > Internal / External
  - Inline style > ID > Class / Attribute / Pseudo-class > Element / Pseudo-element
  - !important
- Unit
  - Absolute: px, cm, mm, in
  - Relative: em, rem, %, vw/vh
- Reset
  - Reset
  - Normalize
- Property types
  - Layout
    - Box model
    - Display
    - Flexbox
    - Position
    - GridCSS
    - z-index
  - Typography
    - font-family, font-size, font-weight
    - line-height, letter-spacing, text-align
    - Color: HEX, RGB, HSL, OKLCH
  - Icon
    - Font Awesome
    - Lucide Icons
    - Heroicons
  - Background
    - Color
    - Image
    - Size
    - Repeat
    - Position
    - Attachment
  - Effect
    - Box shadow
    - Text shadow
    - Opacity
  - Filter
    - Blur
    - Brightness
    - Grayscale
    - Contrast
  - Transform
    - Translate
    - Rotate
    - Scale
    - Skew
  - Transition
    - transition-delay
    - transition-duration
    - transition-property
    - transition-timing-function
  - Animation
    - @keyframes
    - animation-name
    - animation-delay
    - animation-direction
    - animation-duration
    - animation-iteration-count
    - animation-timing-function
  - Interactivity
    - Cursor
    - Pointer events
    - User select
    - Scroll behavior
- Function
  - calc()
  - var()
- Responsive Design
  - Mobile-first / Desktop-first
  - Media Queries
  - Breakpoints

## Module 4: Tailwind CSS - Tăng tốc UI

- Introduction
- Setup
- Core
  - Layout
  - Typography
  - Background
  - Effect
  - Filter
  - Transform
  - Transition
  - Animation
- Practice

## Module 5: Dự án Frontend đầu tay

- Convert Figma/Photoshop sang code
- Phân tích bản thiết kế và lên kế hoạch
- Thực hành: Build và deploy lên Github Pages

## Module 6: JavaScript - Trái tim của Web

- Intro
  - Features
  - Integration
- Variables
- Basic data types
- Operators & Expressions
- Conditions
- Loops

- Advanced data types
  - Strings
  - Numbers
  - Functions
  - Objects
  - Arrays
  - Classes

- Advanced concepts
  - Scope
  - Context
  - Closure
  - Recursion

- Built-in objects
  - Math & Date
  - Map & Set
  - JSON
  - Error

- Module
  - ES Modules

- Web APIs
  - DOM
    - DOM Tree
    - Select elements
    - Manipulate elements
    - Create elements
    - Delete elements
    - DOM Events
  - BOM
    - Window
    - Screen
    - Location
    - History
    - Navigator
    - Storage

- Asynchronous
  - Event Loop, Call Stack, Task Queue
  - Callback
  - Promise
  - Async/Await
  - Fetch API

## Module 7: TypeScript - Javascript có type

- Giới thiệu và cài đặt
  - Giới thiệu về TypeScript
  - Cài đặt TypeScript

- Kiểu dữ liệu
  - string, number, boolean
  - function
  - object
  - interface
    - Declaration merging
  - array
  - union
  - intersection
  - null, undefined, any, unknown
  - Type alias
  - Type annotation

- TS nâng cao
  - Generic
  - Type guards
    - typeof
    - instanceof
    - Type predicate
  - Utility types
    - Partial
    - Record
    - Parameters
  - Type assertion
    - Const assesertion
  - DOM types

  - keyof
  - indexed access
  - conditional types
  - mapped types
  - template literal types

- OOP
  - Tư duy hướng đối tượng
  - Classes
  - Tính đóng gói
  - Tính trừu tượng
  - Tính kế thừa
  - Tính đa hình

- Modules
  - import type

- Project setup
  - Node.js, npm
  - Vite
  - Postman/Swagger

## Module 8: React - Thư viện UI hàng đầu

- React Core
  - Setup React (Javascript hoặc TypeScript)
  - Components: Function components
  - JSX: Render HTML trong Javascript
  - Events: Xử lý sự kiện
  - Props: Truyền dữ liệu giữa components
  - State: useState và quản lý state
  - Debugging: React DevTools và Source Maps

- React Hooks
  - useEffect: Side effects và lifecycle
  - useReducer: Quản lý state phức tạp
  - useContext: Share data giữa components
  - useRef: DOM refs và mutable values
  - useImperativeHandle: Tùy chỉnh ref cho component con
  - useMemo: Tối ưu hiệu năng với memoization
  - useCallback: Tối ưu hiệu năng cho callback functions
  - Custom Hooks: Tái sử dụng logic

- Forms và Validation
  - Forms trong React: Controlled vs Uncontrolled
  - React Hook Form: Form handling hiện đại
  - Zod: Schema validation
  - Error handling và UX
  - Thực hành: Form đăng ký với validation

- State Management
  - State Management: Khi nào cần?
  - Zustand: Modern và đơn giản
  - Thực hành: Global state với Zustand

- Data Fetching
  - TanStack Query: Data fetching hiện đại
  - Queries và Mutations
  - Caching và Background sync
  - Loading và Error handling
  - Pagination: UI và logic phân trang
  - Debounce và Throttle: Optimize performance
  - Thực hành: Fetch data với TanStack Query

- Routing và Project
  - React Router: Multi-page với BrowserRouter, Routes, Route
  - SPA với Link và NavLink
  - Multi-layout với Outlet
  - Dynamic routing với useParams
  - Query params với useSearchParams
  - Scroll restoration với useLocation
  - Navigation guards với useNavigate
  - Protected routes

- Thực hành: Threads Clone - Social App Frontend
  - Vite
  - TailwindCSS
  - React Router xây dựng pages và layouts
  - Zustand quản lý client state
  - TanStack Query + Axios fetch data từ API

## Module 9: NextJS - React Production Framework

- NextJS Fundamentals
  - App Router: File-based routing
  - Server Components vs Client Components
  - Dynamic Routes và params
  - Layouts và Templates

- Data & Rendering
  - Rendering modes: CSR, SSR, SSG, ISR
  - Server Actions: Form handling
  - Data Fetching và Caching
  - Error và Loading states

- Performance & SEO
  - Images và Fonts optimization
  - Code splitting và Lazy loading
  - Web Vitals: LCP, FID, CLS
  - Metadata và SEO
  - Thực hành: Blog với NextJS 15

## Module 10: NodeJS & ExpressJS - Backend Development

- NodeJS Fundamentals
  - Giới thiệu Node.js và Runtime
  - Module System (CommonJS & ES Modules)
  - NPM & Yarn - Quản lý package
  - File System, Path, Events
  - Async programming: Callback, Promises, Async/Await

- ExpressJS - Web Framework
  - Setup Express server
  - Routing và Route parameters
  - Middleware
  - Request & Response handling
  - RESTful API design
  - Error handling

- Database
  - MongoDB & Mongoose (NoSQL)
  - PostgreSQL & Prisma (SQL - khuyến nghị)
  - CRUD operations
  - Relationships và Query nâng cao
  - Indexing và Performance

- Authentication & Authorization
  - JWT (JSON Web Token)
  - Password hashing (bcrypt)
  - Login/Register
  - Protected routes
  - Refresh Token

- Advanced Backend
  - Validation (Zod)
  - Logging
  - Environment variables (dotenv)
  - File upload (Multer)
  - Email service
  - Rate limiting & Security best practices
  - API Documentation (Swagger)

- Testing
  - Unit test & Integration test
  - Jest & Supertest

- Thực hành dự án
  - Xây dựng Full Backend cho Social App / E-commerce / Blog

## Module 11: Deploy & DevOps - Đưa website lên Internet

- Deployment Frontend
  - Deploy Next.js lên Vercel
  - Deploy static site lên Netlify / Github Pages

- Deployment Backend
  - Deploy Node.js + Express lên Render / Railway / Fly.io
  - Deploy Database (MongoDB Atlas, Neon, Supabase)

- CI/CD cơ bản
  - Github Actions

- Domain & HTTPS
  - Mua domain và cấu hình DNS
  - SSL Certificate

- Performance & Monitoring
  - Environment variables quản lý
  - Logging và Error tracking
  - Basic monitoring

## Module 12: AI Coding - Làm việc thông minh và hiệu suất

- Sử dụng AI (ChatGPT, Claude, Grok, Cursor) để hỗ trợ coding
- Prompt engineering cho lập trình viên
- AI Code Review & Debugging
- Tối ưu workflow với AI tools
- Xây dựng dự án nhanh hơn với AI
- Best practices khi dùng AI trong phát triển phần mềm
