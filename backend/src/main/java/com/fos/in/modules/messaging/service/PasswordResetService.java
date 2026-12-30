
package com.fos.in.modules.messaging.service;

import com.fos.in.modules.messaging.dto.ForgotPasswordRequest;
import com.fos.in.modules.messaging.dto.PasswordResetResponse;
import com.fos.in.modules.messaging.dto.ResetPasswordRequest;

public interface PasswordResetService {

	PasswordResetResponse requestReset(ForgotPasswordRequest request);

	PasswordResetResponse resetPassword(ResetPasswordRequest request);
}
