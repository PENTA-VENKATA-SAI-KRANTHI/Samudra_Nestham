// Coastal districts of Andhra Pradesh. Positions are a few kilometres offshore of the main landing place.
const P = (te, en, code, lat, lon) => ({ te, en, code, at: [lat, lon] });
export const PLACES = {
  srikakulam: P('శ్రీకాకుళం', 'Srikakulam', 'SKL', 18.3, 84.18), vizianagaram: P('విజయనగరం', 'Vizianagaram', 'VZM', 17.98, 83.62), visakhapatnam: P('విశాఖపట్నం', 'Visakhapatnam', 'VSP', 17.68, 83.32),
  kakinada: P('కాకినాడ', 'Kakinada', 'KKD', 16.97, 82.3), konaseema: P('కోనసీమ', 'Konaseema', 'KNS', 16.3, 81.78), narasapuram: P('నరసాపురం', 'Narasapuram', 'NSP', 16.3, 81.65), machilipatnam: P('మచిలీపట్నం', 'Machilipatnam', 'MTM', 16.16, 81.2),
  bapatla: P('బాపట్ల, నిజాంపట్నం', 'Bapatla, Nizampatnam', 'BPT', 15.84, 80.68), ongole: P('ఒంగోలు', 'Ongole', 'OGL', 15.42, 80.22), nellore: P('నెల్లూరు, కృష్ణపట్నం', 'Nellore, Krishnapatnam', 'NLR', 14.25, 80.16)
};
