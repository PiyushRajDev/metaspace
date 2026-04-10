import { Router } from 'express'
import passport from 'passport'
import { Strategy as GoogleStrategy } from 'passport-google-oauth20'
import { config } from '../config.js'
import { requireAuth } from '../middleware/auth.js'
import * as authController from '../controllers/auth.controller.js'
import { findOrCreateGoogleUser } from '../services/auth.service.js'

passport.use(new GoogleStrategy(
  {
    clientID: config.GOOGLE_CLIENT_ID,
    clientSecret: config.GOOGLE_CLIENT_SECRET,
    callbackURL: config.GOOGLE_CALLBACK_URL,
  },
  async (_accessToken, _refreshToken, profile, done) => {
    try {
      const result = await findOrCreateGoogleUser(profile)
      done(null, result)
    } catch (err) {
      done(err as Error)
    }
  }
))

export const authRouter = Router()

authRouter.post('/register', authController.register)
authRouter.post('/login', authController.login)
authRouter.get('/me', requireAuth, authController.getMe)

authRouter.get('/google', passport.authenticate('google', { scope: ['profile', 'email'], session: false }))

authRouter.get('/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${config.CLIENT_URL}/login?error=oauth` }),
  (req, res) => {
    const result = req.user as { token: string }
    res.redirect(`${config.CLIENT_URL}/auth/callback?token=${result.token}`)
  }
)
