export declare class SendPhoneVerificationDto {
    phone: string;
}
export declare class VerifyPhoneCodeDto {
    phone: string;
    code: string;
}
export declare class PhoneLoginDto {
    phone: string;
    code: string;
}
export declare class PhoneRegisterDto {
    phone: string;
    code: string;
    firstName: string;
    lastName: string;
}
export declare class VerifyPhoneSetupDto {
    code: string;
}
