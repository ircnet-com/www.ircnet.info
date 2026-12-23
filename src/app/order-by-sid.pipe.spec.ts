import {OrderBySIDPipe} from './order-by-sid.pipe';

describe('OrderBySIDPipe', () => {
  const pipe = new OrderBySIDPipe();

  it('sorts a copy, preserving the special 0PN ordering and unidentified entries', () => {
    const items = [
      {sid: '0PNB', name: 'special2'},
      {name: 'unknown1'},
      {sid: '002', name: 'second'},
      {sid: null, name: 'unknown2'},
      {sid: '001', name: 'first'},
      {sid: '0PNA', name: 'special1'}
    ];
    expect(pipe.transform(items).map(item => item.name)).toEqual([
      'first', 'second', 'special1', 'special2', 'unknown1', 'unknown2'
    ]);
    expect(items[0].name).toBe('special2');
    expect(pipe.transform(undefined)).toEqual([]);
  });
});
