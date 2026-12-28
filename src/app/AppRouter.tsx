import { Navigate, Route, Routes } from 'react-router-dom';
import { App as BoardPage } from '../App';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { VerifyEmailPage } from '../features/auth/VerifyEmailPage';
import { AcceptInvitePage } from '../features/auth/AcceptInvitePage';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/accept-invite" element={<AcceptInvitePage />} />
      <Route path="/:familyId/child-board" element={<BoardPage />} />
      <Route path="/:familyId/child-board/:childId" element={<BoardPage />} />
      <Route path="/:familyId/child-board/:childId/history" element={<BoardPage />} />
      <Route path="/:familyId/parent-board/:parentId" element={<BoardPage />} />
      <Route path="/:familyId/parent-board/:parentId/history" element={<BoardPage />} />
      <Route path="/:familyId/history" element={<BoardPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
