import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, userOf } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { callsService } from './calls.service.js';

const declineSchema = z.object({
  reason: z.string().trim().min(1, 'Pick a reason.').max(60),
  message: z.string().trim().max(300, 'Keep it under 300 characters.').default(''),
  sendBookingLink: z.boolean().default(true),
});
const cancelSchema = z.object({ ids: z.union([z.array(z.string()).min(1), z.literal('all-upcoming')]) });

export const callsRouter = Router();
callsRouter.use(requireAuth);

callsRouter.get('/', (req, res) => res.json(callsService.overview(userOf(req))));
callsRouter.get('/next', (req, res) => res.json({ call: callsService.next(userOf(req)) }));
callsRouter.post('/:id/accept', (req, res) => res.json(callsService.accept(userOf(req), req.params.id)));
callsRouter.post('/:id/decline', validate(declineSchema), (req, res) =>
  res.json(callsService.decline(userOf(req), req.params.id, req.body)),
);
callsRouter.post('/:id/undo-decline', (req, res) => res.json(callsService.undoDecline(userOf(req), req.params.id)));
callsRouter.post('/cancel', validate(cancelSchema), (req, res) => res.json(callsService.cancel(userOf(req), req.body.ids)));
