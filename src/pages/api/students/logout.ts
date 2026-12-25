import type { APIRoute } from 'astro';
import { isHttps, isSameOrigin } from '../../../server/auth';
import { endStudentSession } from '../../../server/students';

export const POST: APIRoute = ({ request, url, cookies, redirect }) => {
  if (!isSameOrigin(request, url)) {
    return new Response('Cross-site request refused', { status: 403 });
  }
  endStudentSession(cookies, isHttps(request, url));
  return redirect('/students/login/?signed-out', 303);
};
