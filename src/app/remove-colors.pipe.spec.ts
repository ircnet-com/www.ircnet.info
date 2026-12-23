import { RemoveColorsPipe } from './remove-colors.pipe';
import { RemoveColorsService } from './remove-colors.service';

describe('RemoveColorsPipe', () => {
  it('create an instance', () => {
    const pipe = new RemoveColorsPipe(new RemoveColorsService());
    expect(pipe).toBeTruthy();
  });
});
