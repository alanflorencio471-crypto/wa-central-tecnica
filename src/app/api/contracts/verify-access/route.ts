import { NextRequest, NextResponse } from 'next/server';
import { getServiceContractByIdOrToken } from '@/lib/service-contracts';
import {
  CONTRACT_ACCESS_TTL_SECONDS,
  extractContractPinFromDocument,
  getContractAccessCookieName,
  normalizePinInput,
  signContractAccessCookie,
  verifyContractPin,
} from '@/lib/contract-access';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = typeof body?.token === 'string' ? body.token.trim() : '';
    const pin = normalizePinInput(typeof body?.pin === 'string' ? body.pin : '');

    if (!token) {
      return NextResponse.json(
        { error: 'Link do contrato inválido ou incompleto.' },
        { status: 400 }
      );
    }

    if (pin.length !== 3) {
      return NextResponse.json(
        { error: 'Informe os 3 primeiros números do CNPJ da contratante.' },
        { status: 400 }
      );
    }

    const contract = await getServiceContractByIdOrToken({ token });
    if (!contract) {
      return NextResponse.json(
        { error: 'Contrato não encontrado.' },
        { status: 404 }
      );
    }

    const expectedPin = extractContractPinFromDocument(contract.partner_cnpj);
    if (!expectedPin) {
      return NextResponse.json(
        {
          error:
            'O CNPJ da contratante ainda não foi cadastrado neste contrato. Solicite à equipe a atualização do cadastro para liberar o acesso.',
        },
        { status: 422 }
      );
    }

    if (!verifyContractPin(pin, expectedPin)) {
      return NextResponse.json(
        {
          error:
            'Código incorreto. Informe os 3 primeiros números do CNPJ da contratante.',
        },
        { status: 401 }
      );
    }

    const cookieName = getContractAccessCookieName(contract.share_token);
    const cookieValue = signContractAccessCookie({
      contractId: contract.id,
      shareToken: contract.share_token,
      expectedPin,
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set(cookieName, cookieValue, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/manual',
      maxAge: CONTRACT_ACCESS_TTL_SECONDS,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: 'Não foi possível validar o acesso. Tente novamente.' },
      { status: 500 }
    );
  }
}
