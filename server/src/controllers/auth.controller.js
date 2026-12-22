import { AuthService } from '../services/auth.service.js';

export const syncSession = async (req, res, next) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required', code: 'UNAUTHORIZED' },
      });
    }

    const { displayName, photoURL, preferredLanguage } = req.body || {};

    const user = await AuthService.syncSession(req.user, {
      displayName,
      photoURL,
      preferredLanguage,
    });

    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    if (!req.user?.uid) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required', code: 'UNAUTHORIZED' },
      });
    }

    const data = await AuthService.getMe(req.user.uid);
    if (!data || !data.user) {
      return res.status(404).json({
        success: false,
        error: { message: 'User profile not found', code: 'USER_NOT_FOUND' },
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
};

