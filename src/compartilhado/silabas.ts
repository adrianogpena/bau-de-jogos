/**
 * Divisão em sílabas das palavras do dicionário. A chave é a palavra escrita, que já
 * muda por variante (cachorro, cão, autocarro...), então vale para pt-PT e pt-BR.
 */
const LISTA =
  'a·be·lha a·nel a·não au·to·car·ro a·vi·ão a·vó ba·lan·ça ba·lei·a ba·na·na bar·co bar·ri·ga be·bé be·bê bi·ci·cle·ta bi·co bo·ca bo·la bo·lo bor·bo·le·ta bru·xa bur·ro ca·chor·ro ca·dei·ra ca·ma ca·mi·nhão ca·mi·ão can·de·ei·ro car·ro car·ru·a·gem ca·sa ca·va·lo ca·ver·na ca·ça·dor ce·lu·lar ce·nou·ra ces·ta ces·to cha·mi·né cha·péu cho·co·la·te ci·gar·ra co·bra co·e·lho co·lher com·boi·o co·ra·ção cor·da co·ro·a cor·vo cão di·a·man·te e·le·fan·te es·pe·lho fei·ti·cei·ro fi·ta flor fo·lha for·mi·ga for·no fri·go·rí·fi·co ga·lo ga·to ge·la·dei·ra ge·la·do giz gru·ta gé·nio gê·nio i·lha ja·ne·la jar·ro jau·la la·drão lam·pa·ri·na la·ran·ja la·rei·ra le·bre lei·te le·nha·dor le·ão li·vro lo·bo lu·a lá·pis lâm·pa·da ma·ca·co ma·cha·do ma·dei·ra ma·çã me·sa me·ta mo·ran·go ne·ve o·lhos o·re·lhas os·so o·vo pa·lha pa·lá·cio pa·ne·la pa·to pe·dra pei·xe pe·ra por·co por·qui·nho por·ta po·ço pra·to prin·ce·sa prín·ci·pe pás·sa·ro pão quei·jo ra·po·sa ra·to re·de rei re·ló·gio sa·co san·des san·du·í·che sa·pa·to sa·po sol so·pa sor·ve·te su·co su·mo tam·bor tar·ta·ru·ga te·le·mó·vel te·sou·ro ti·jo·lo to·ma·te tran·ca trem tri·go trin·co u·vas va·ca vi·o·li·no á·guia ár·vo·re ó·cu·los ô·ni·bus';

const SILABAS = new Map(LISTA.split(' ').map((p) => [p.replaceAll('·', ''), p.split('·')] as const));

/** Sílabas da palavra; sem divisão cadastrada, devolve a palavra inteira como uma só parte. */
export function silabasDe(palavra: string): string[] {
  return SILABAS.get(palavra.toLocaleLowerCase('pt')) ?? [palavra];
}
