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

// 연결 상태 확인 미들웨어 (라우터 마운트 전)
app.use('/todos', (req, res, next) => {
  const readyState = mongoose.connection.readyState;
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (readyState !== 1) {
    const stateMessages = {
      0: '연결 끊김',
      2: '연결 중...',
      3: '연결 해제 중...'
    };
    console.warn(`DB 연결 상태: ${readyState} (${stateMessages[readyState] || '알 수 없음'})`);
    return res.status(503).json({ 
      error: '데이터베이스 연결되지 않음', 
      detail: `MongoDB 연결 상태: ${stateMessages[readyState] || '알 수 없음'}. 잠시 후 다시 시도해주세요.`,
      readyState: readyState
    });
  }
  next();
});

// /todos 라우터 마운트
app.use('/todos', todosRouter);

// 서버 먼저 시작 (Heroku 요구사항)
const server = app.listen(PORT, () => {
  console.log(`서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`MONGODB_URI: ${process.env.MONGODB_URI ? '설정됨' : '설정되지 않음'}`);
  if (process.env.MONGODB_URI) {
    // URI의 일부만 표시 (보안)
    const uriPreview = process.env.MONGODB_URI.replace(/\/\/[^:]+:[^@]+@/, '//***:***@');
    console.log(`MongoDB URI: ${uriPreview}`);
  }
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`포트 ${PORT}가 이미 사용 중입니다. 다른 포트를 사용하거나 실행 중인 프로세스를 종료해주세요.`);
  } else {
    console.error('서버 시작 오류:', err);
  }
  process.exit(1);
});

// DB 연결 옵션 (Heroku 환경 대응)
const mongooseOptions = {
  serverSelectionTimeoutMS: 30000, // 30초
  connectTimeoutMS: 30000, // 30초
  socketTimeoutMS: 45000, // 45초
  bufferMaxEntries: 0, // 버퍼링 비활성화 (연결 전 쿼리 거부)
  bufferCommands: false, // 버퍼링 비활성화
};

// DB 연결 시도 (서버는 이미 시작됨)
console.log('MongoDB 연결 시도 중...');
if (MONGODB_URI && MONGODB_URI !== 'mongodb://localhost:27017/todo-app') {
  mongoose.connect(MONGODB_URI, mongooseOptions)
    .then(() => {
      console.log('✅ MongoDB 연결 성공');
      console.log(`연결 상태: ${mongoose.connection.readyState} (1 = connected)`);
      mongoose.connection.on('error', (err) => {
        console.error('❌ MongoDB 연결 오류:', err.message);
      });
      mongoose.connection.on('disconnected', () => {
        console.warn('⚠️ MongoDB 연결 끊김. 재연결 시도...');
        // 재연결 시도
        setTimeout(() => {
          console.log('재연결 시도 중...');
          mongoose.connect(MONGODB_URI, mongooseOptions)
            .then(() => console.log('✅ 재연결 성공'))
            .catch(err => {
              console.error('❌ 재연결 실패:', err.message);
            });
        }, 5000);
      });
      mongoose.connection.on('connected', () => {
        console.log('✅ MongoDB 연결됨');
      });
    })
    .catch((error) => {
      console.error('❌ MongoDB 연결 실패:', error.message);
      console.error('에러 상세:', error);
      console.warn('⚠️ 서버는 실행 중이지만 DB 연결이 없습니다.');
      console.warn('MONGODB_URI 환경 변수를 확인해주세요.');
    });
} else {
  console.warn('⚠️ MONGODB_URI가 설정되지 않았거나 기본값입니다.');
  console.warn('현재 URI:', MONGODB_URI);
  console.warn('환경 변수 MONGODB_URI를 설정해주세요.');
}
