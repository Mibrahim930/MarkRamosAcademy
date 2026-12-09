import type { APIRoute } from 'astro';
import { endSession, isHttps, isSameOrigin } from '../../../server/auth';

export const POST: APIRoute = ({ request, url, cookies, redirect }) => {
  if (!isSameOrigin(request, url)) {
    return new Response('Cross-site request refused', { status: 403 });
  }
  endSession(cookies, isHttps(request, url));
  return redirect('/admin/login/?signed-out', 303);
};
