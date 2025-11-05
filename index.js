import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import todosRouter from './routers/todos.js';

const app = express();
const PORT = process.env.PORT || 5001;

// MongoDB 연결 문자열 (환경변수 우선, 기본 로컬)
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/todo-app';
if (!process.env.MONGODB_URI) {
  console.warn('경고: MONGODB_URI가 설정되지 않아 로컬 기본값을 사용합니다. (.env 파일 또는 환경 변수 확인)');
}

// JSON 바디 파서
app.use(express.json());

// CORS 허용 (필요시 origin 화이트리스트로 제한 가능)
app.use(cors({ origin: true, credentials: true }));
// 프리플라이트 캐시 향상 (선택)
app.options('*', cors({ origin: true, credentials: true }));

// 기본 라우트
app.get('/', (req, res) => {
  res.json({ message: 'Todo Backend API is running' });
});

// /todos 라우터 마운트
app.use('/todos', todosRouter);

// 서버 먼저 시작 (DB 여부와 무관하게 기동)
const server = app.listen(PORT, () => {
  console.log(`서버가 포트 ${PORT}에서 실행 중입니다.`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`포트 ${PORT}가 이미 사용 중입니다. 다른 포트를 사용하거나 실행 중인 프로세스를 종료해주세요.`);
  } else {
    console.error('서버 시작 오류:', err);
  }
  process.exit(1);
});

// DB 연결 시도 (성공 시에만 멘트 출력, 실패해도 서버는 유지)
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('연결 성공');
  })
  .catch((error) => {
    console.error('MongoDB 연결 실패:', error.message);
    console.warn('DB 연결 실패 상태로 서버는 계속 동작합니다. 환경 변수와 MongoDB 상태를 확인하세요.');
  });
