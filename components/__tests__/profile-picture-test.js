import { deleteObject, ref } from 'firebase/storage';
import { deleteReplacedPicture } from '../profilePicture';

jest.mock('@/firebase/firebaseConfig', () => ({ storage: {} }));
jest.mock('firebase/storage', () => ({
  deleteObject: jest.fn(async () => {}),
  ref: jest.fn(),
}));

beforeEach(() => jest.clearAllMocks());

it('deletes the uploaded picture that was replaced', async () => {
  const picture = { fullPath: 'profilePictures/sam/1.jpg' };
  ref.mockReturnValue(picture);
  await deleteReplacedPicture('sam', 'https://storage/1.jpg');
  expect(deleteObject).toHaveBeenCalledWith(picture);
});

it('leaves every other picture alone', async () => {
  await deleteReplacedPicture('sam', null);
  ref.mockReturnValue({ fullPath: 'profilePictures/samuel/1.jpg' });
  await deleteReplacedPicture('sam', 'https://storage/1.jpg');
  // This is what Firebase does with the address of a Google picture.
  ref.mockImplementation(() => {
    throw new Error('Invalid URL');
  });
  await deleteReplacedPicture('sam', 'https://lh3.googleusercontent.com/a');
  expect(deleteObject).not.toHaveBeenCalled();
});

it('does not fail the save when the old picture stays', async () => {
  ref.mockReturnValue({ fullPath: 'profilePictures/sam/1.jpg' });
  deleteObject.mockRejectedValueOnce(new Error('offline'));
  await expect(
    deleteReplacedPicture('sam', 'https://storage/1.jpg'),
  ).resolves.toBeUndefined();
});
