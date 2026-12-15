import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
import { MailService } from './mail.service';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

it('문의 메일은 사용자 입력을 HTML이 아닌 본문 텍스트로 표시한다', async () => {
  const sendMail = jest.fn().mockResolvedValue({});
  (createTransport as jest.Mock).mockReturnValue({ sendMail });
  const mail = new MailService(
    new ConfigService({ SMTP_FROM: 'test@example.com' }),
    new Logger(),
  );
  await mail.sendInquiryNotification({
    id: 'q1',
    email: 'teacher@example.com',
    type: 'GENERAL',
    subject: '자료 & 문의',
    content: '<b>수업</b> "계획"',
  });
  expect(sendMail).toHaveBeenCalledTimes(1);
  const html = sendMail.mock.calls[0][0].html;
  expect(html).toContain('자료 &amp; 문의');
  expect(html).toContain('&lt;b&gt;수업&lt;/b&gt; &quot;계획&quot;');
  expect(html).not.toContain('<b>수업</b>');
});
