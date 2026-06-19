/* Supabase 클라이언트 초기화
 * SUPABASE_URL과 SUPABASE_ANON_KEY를 실제 프로젝트 값으로 교체하세요.
 * Supabase 대시보드 > Settings > API 에서 확인 가능합니다.
 */
const SUPABASE_URL = 'https://zxyflwnnlrliuezpwdmu.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp4eWZsd25ubHJsaXVlenB3ZG11Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4MjE4NzYsImV4cCI6MjA5NzM5Nzg3Nn0.I3LRk_OY1rqK1WWW4_ptEOfIbsXQwSJoF3H4J2bQ67c'

const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
